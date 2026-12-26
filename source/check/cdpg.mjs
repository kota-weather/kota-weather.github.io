import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
export const SHOTS = process.env.SHOTS;
export const APP = 'http://localhost:4173/';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function launch(port, profile) {
  mkdirSync(profile, { recursive: true });
  const p = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', 'about:blank'], { stdio: 'ignore' });
  let v; for (let i = 0; i < 60 && !v; i++) { await sleep(250); v = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json()).catch(() => null); }
  const ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let n = 0; const wait = new Map(); const subs = new Set();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w?.[1](new Error(d.error.message)) : w?.[0](d.result); } else for (const s of subs) s(d); };
  const send = (method, params = {}, sessionId) => new Promise((a, b) => { const id = ++n; wait.set(id, [a, b]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  async function page({ w = 375, h = 812, mobile = true, media = [], store = {}, before = '', noMap = false, dpr = 1 } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    const kids = []; const log = []; const reqs = []; let net = null; let rule = null;
    subs.add((d) => {
      if (d.method === 'Target.attachedToTarget' && d.sessionId === sessionId) { const k = d.params.sessionId; kids.push(k); (async () => { if (net) await send('Network.enable', {}, k).then(() => send('Network.emulateNetworkConditions', net, k)).catch(() => {}); send('Runtime.runIfWaitingForDebugger', {}, k).catch(() => {}); })(); }
      if (d.sessionId !== sessionId) return;
      if (d.method === 'Runtime.exceptionThrown') log.push('EXC ' + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 250));
      if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) log.push(d.params.type + ' ' + d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 250));
      if (d.method === 'Network.requestWillBeSent') reqs.push({ t: Date.now(), url: d.params.request.url });
      if (d.method === 'Fetch.requestPaused') { const id = d.params.requestId; const r = rule?.(d.params.request.url) ?? {}; const go = () => (r.status ? s('Fetch.fulfillRequest', { requestId: id, responseCode: r.status, responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Content-Type', value: 'application/json' }], body: Buffer.from(r.body ?? '{}').toString('base64') }) : r.fail ? s('Fetch.failRequest', { requestId: id, errorReason: 'InternetDisconnected' }) : s('Fetch.continueRequest', { requestId: id })).catch(() => {}); r.delay ? setTimeout(go, r.delay) : go(); }
    });
    await s('Page.enable'); await s('Runtime.enable'); await s('Network.enable');
    await s('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
    await s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (dpr !== 1) await s("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
    if (mobile) await s('Emulation.setTouchEmulationEnabled', { enabled: true });
    if (media.length) await s('Emulation.setEmulatedMedia', { features: media });
    if (noMap) await s('Network.setBlockedURLs', { urls: ['*tiles.openfreemap.org*', '*elevation-tiles-prod*'] });
    const init = Object.entries(store).map(([k, v]) => `if(localStorage.getItem(${JSON.stringify(k)})===null)localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(JSON.stringify(v))});`).join('') + before;
    if (init) await s('Page.addScriptToEvaluateOnNewDocument', { source: `try{${init}}catch(e){}` });
    const P = {
      s, log, reqs, sessionId,
      ev: async (e) => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval'); return r.result.value; },
      go: (u = APP) => s('Page.navigate', { url: u }),
      size: (w, h, m = true) => s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: m }),
      until: async (e, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await P.ev(e).catch(() => false)) return Date.now() - t; await sleep(100); } return null; },
      intercept: async (f) => { rule = f; await s('Fetch.enable', { patterns: [{ urlPattern: '*open-meteo.com*' }, { urlPattern: '*photon*' }] }); },
      net: async (c) => { net = c; await s('Network.emulateNetworkConditions', c); for (const k of kids) await send('Network.enable', {}, k).then(() => send('Network.emulateNetworkConditions', c, k)).catch(() => {}); },
      shot: async (name) => { const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(`${SHOTS}/${name}.jpg`, Buffer.from(data, 'base64')); },
      click: async (sel) => P.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;e.click();return true})()`),
      text: () => P.ev(`document.querySelector('#content').innerText.slice(0,260)`),
    };
    return P;
  }
  return { page, send, close: async () => { await send('Browser.close').catch(() => {}); setTimeout(() => p.kill(), 1500); } };
}
export const OFF = { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
export const ON = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
export const SLOW = { offline: false, latency: 2000, downloadThroughput: 50000, uploadThroughput: 50000 };
export const SPOT = { spot: { lat: 41.9973, lon: 21.428, elevation: null, name: 'Skopje' }, open: true, camera: null, tilt: null, layer: null };
export const loaded = `!!document.querySelector('.hero .temp')`;
