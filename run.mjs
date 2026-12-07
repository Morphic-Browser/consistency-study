// Consistency study runner (MOR-22). MIT licence.
// Runs the Consistency check page in Chrome across a fixed matrix of setups and writes the verdicts only.
//
//   node run.mjs --url https://morphicbrowser.com/check --runs 30 [--headless] [--only C0,C2a] [--os-scale 2] [--out results]
//
// Every run starts Chrome with a fresh profile (a new temporary user-data-dir), opens the page, waits until the check is
// done (#check[data-state="done"]), reads the eleven verdicts from #check-report and closes Chrome. Nothing else is read:
// no addresses, no raw values, no browser version. Chrome is driven over the DevTools protocol with Node's own WebSocket
// and fetch (Node 22+), so nothing has to be installed. CHROME=<path> picks the browser.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir, platform } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (name, dflt) => { const i = process.argv.indexOf('--' + name); return i < 0 ? dflt : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const URL_ = arg('url', 'https://morphicbrowser.com/check');
const RUNS = Number(arg('runs', 30));
const HEADLESS = !!arg('headless', false);
const ONLY = arg('only', '') ? String(arg('only')).split(',') : null;
const OUT = join(HERE, String(arg('out', 'results')));
const CHROME = process.env.CHROME || {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
}[platform()] || 'google-chrome';
const spoof = (name) => readFileSync(join(HERE, 'spoofs', name), 'utf8');

// The matrix. zoom: the page zoom of the fresh profile (Chrome's own zoom, set in its preferences); window: the window size; place: a modelled place (time zone, locale and the language
// header of another country than the connection's) where no proxy with a foreign exit is available; init: init scripts.
const MODELLED_PLACE = { timezone: 'America/Sao_Paulo', locale: 'pt-BR', acceptLanguage: 'pt-BR,pt;q=0.9' };
const SETUPS = [
  { id: 'C0', variant: 'base' },
  { id: 'C0', variant: 'zoom-90', zoom: 0.9 },
  { id: 'C0', variant: 'zoom-110', zoom: 1.1 },
  { id: 'C0', variant: 'zoom-125', zoom: 1.25 },
  { id: 'C0', variant: 'zoom-150', zoom: 1.5 },
  { id: 'C0', variant: 'window-small', window: [1024, 700] },
  { id: 'C1', variant: 'modelled', place: MODELLED_PLACE },
  { id: 'C2a', variant: 'getters', init: ['c2a-getters.js'] },
  { id: 'C2b', variant: 'proxy', init: ['c2b-proxy.js'] },
  { id: 'C2c', variant: 'main-window-only', init: ['c2c-main-window.js'] },
  { id: 'C3', variant: 'canvas-noise', init: ['c3-canvas-noise.js'] },
  { id: 'C4', variant: 'modelled+getters', place: MODELLED_PLACE, init: ['c2a-getters.js'] },
].filter((s) => !ONLY || ONLY.includes(s.id) || ONLY.includes(s.id + ':' + s.variant));
// Pixel ratio variants are runs of plain Chrome on a display set to that scale in the operating system: Chrome's own
// --force-device-scale-factor reports a screen that disagrees with its available area, so it can't stand for a real
// display. Set the system scale, then run with --os-scale 2 (or 1, 1.5): only C0 runs, labelled dpr-<scale>.
const OS_SCALE = arg('os-scale', '');
if (OS_SCALE) SETUPS.splice(0, SETUPS.length, { id: 'C0', variant: 'dpr-' + OS_SCALE });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.wait = new Map(); this.events = [];
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && this.wait.has(m.id)) { const [ok, ko] = this.wait.get(m.id); this.wait.delete(m.id); m.error ? ko(new Error(m.error.message)) : ok(m.result); } else if (m.method) this.events.push(m); }; }
  static open(url) { return new Promise((ok, ko) => { const ws = new WebSocket(url); ws.onopen = () => ok(new CDP(ws)); ws.onerror = ko; }); }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((ok, ko) => this.wait.set(id, [ok, ko])); }
  async evaluate(expression) { const r = await this.send('Runtime.evaluate', { expression, returnByValue: true }); return r.result.value; }
  close() { try { this.ws.close(); } catch (e) {} }
}

async function oneRun(setup) {
  const dir = mkdtempSync(join(tmpdir(), 'consistency-'));
  if (setup.zoom) {   // Chrome keeps the default page zoom as a level: log(zoom) / log(1.2)
    mkdirSync(join(dir, 'Default'), { recursive: true });
    writeFileSync(join(dir, 'Default', 'Preferences'), JSON.stringify({ partition: { default_zoom_level: { x: Math.log(setup.zoom) / Math.log(1.2) } } }));
  }
  const [w, h] = setup.window || [1440, 900];
  const args = [`--user-data-dir=${dir}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-sync', '--disable-background-networking', `--window-size=${w},${h}`, '--window-position=40,40',
    // a window under others still renders and keeps its timers at full speed
    '--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'];
  if (setup.dpr) args.push(`--force-device-scale-factor=${setup.dpr}`);
  if (setup.place) args.push(`--lang=${setup.place.locale}`, `--accept-lang=${setup.place.acceptLanguage}`);   // the whole browser, workers too
  if (HEADLESS) args.push('--headless=new');
  args.push('about:blank');
  const proc = spawn(CHROME, args, { stdio: 'ignore' });
  let cdp;
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) { await sleep(100); const f = join(dir, 'DevToolsActivePort'); if (existsSync(f)) port = readFileSync(f, 'utf8').split('\n')[0].trim(); }
    if (!port) throw new Error('Chrome did not start');
    let page;
    for (let i = 0; i < 50 && !page; i++) { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); page = list.find((t) => t.type === 'page'); if (!page) await sleep(100); }
    cdp = await CDP.open(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable');
    for (const name of setup.init || []) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: spoof(name) });
    if (setup.place) await cdp.send('Emulation.setTimezoneOverride', { timezoneId: setup.place.timezone });
    await cdp.send('Page.navigate', { url: URL_ });
    let started = null, report = null;
    const t0 = Date.now();
    while (Date.now() - t0 < 15000) {
      await sleep(50);
      if (!started && cdp.events.some((e) => e.method === 'Page.domContentEventFired')) started = Date.now();
      const state = await cdp.evaluate('(document.getElementById("check")||{}).dataset && document.getElementById("check").dataset.state').catch(() => null);
      if (state === 'done') { report = JSON.parse(await cdp.evaluate('document.getElementById("check-report").textContent')); break; }
    }
    if (!report) throw new Error('the check did not finish');
    return { verdicts: report, ms: started ? Date.now() - started : null };
  } finally {
    if (cdp) { await cdp.send('Browser.close').catch(() => {}); cdp.close(); }
    await sleep(300);
    try { proc.kill(); } catch (e) {}
    for (let i = 0; i < 10; i++) { try { rmSync(dir, { recursive: true, force: true }); break; } catch (e) { await sleep(300); } }
  }
}

const day = new Date().toISOString().slice(0, 10);
const env = { os: { win32: 'windows', darwin: 'macos', linux: 'linux' }[platform()] || platform(), mode: HEADLESS ? 'headless' : 'headed' };
const runs = [];
for (const setup of SETUPS) {
  for (let n = 1; n <= RUNS; n++) {
    try {
      const r = await oneRun(setup);
      runs.push({ config: setup.id, variant: setup.variant, run: n, date: day, ...env, ms: r.ms, verdicts: r.verdicts });
      process.stdout.write(`${setup.id}:${setup.variant} #${n} ${r.verdicts.map((v) => v.verdict[0]).join('')} ${r.ms} ms\n`);
    } catch (e) {
      runs.push({ config: setup.id, variant: setup.variant, run: n, date: day, ...env, ms: null, error: String(e.message || e), verdicts: [] });
      process.stdout.write(`${setup.id}:${setup.variant} #${n} ERROR ${e.message}\n`);
    }
  }
}
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'results.json'), JSON.stringify({ license: 'CC BY 4.0', url: URL_, date: day, environment: env, runs: runs.map(({ ms, ...r }) => r) }, null, 1) + '\n');
const csv = ['config,variant,check_id,verdict,run,date,os,mode'];
for (const r of runs) for (const v of r.verdicts) csv.push([r.config, r.variant, v.id, v.verdict, r.run, r.date, r.os, r.mode].join(','));
writeFileSync(join(OUT, 'results.csv'), csv.join('\n') + '\n');
const times = runs.map((r) => r.ms).filter((x) => x != null).sort((a, b) => a - b);
writeFileSync(join(OUT, 'timing.json'), JSON.stringify({ runs: times.length, median_ms: times[Math.floor(times.length / 2)] ?? null, max_ms: times.at(-1) ?? null }, null, 1) + '\n');
console.log(`${runs.length} runs, ${runs.filter((r) => r.error).length} errors -> ${OUT}`);
