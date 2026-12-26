// Checks that the film starts by itself, has no pause, loops, and rests out of sight. Serve site/ on port 4180 first.
import { launch, sleep } from './cdpg.mjs';
import { tmpdir } from 'node:os';
const b = await launch(9351, `${tmpdir()}/kota-film-${Date.now()}`), out = [];
const ok = (n, v) => { out.push(v); console.log(v ? 'ok  ' : 'FAIL', n); };
const state = "JSON.stringify((v=>({on:!v.paused,t:v.currentTime,loop:v.loop,src:v.currentSrc.split('/').pop()}))(document.querySelector('video')))";
for (const [w, h, path] of [[375, 812, ''], [1440, 900, 'mk/']]) {
  const p = await b.page({ w, h, mobile: w < 800 }); await p.go('http://localhost:4180/' + path);
  const took = await p.until("(v=>v&&!v.paused&&v.currentTime>0&&v.duration>0)(document.querySelector('video'))"); console.log(`${w} playing after ${took} ms`);
  let s = JSON.parse(await p.ev(state)); ok(`${w} starts by itself (${s.src})`, s.on && s.t > 0 && s.loop);
  await p.ev("document.querySelector('.hero').click();document.querySelector('video').click()"); await sleep(300);
  ok(`${w} a tap does not stop it`, JSON.parse(await p.ev(state)).on);
  await p.ev("document.querySelector('video').pause()"); await sleep(500); ok(`${w} starts again if something stops it`, JSON.parse(await p.ev(state)).on);
  await p.ev("(v=>v.currentTime=v.duration-.4)(document.querySelector('video'))"); await sleep(1800); s = JSON.parse(await p.ev(state)); ok(`${w} loops`, s.on && s.t < 5);
  await p.ev("scrollTo({top:4000,behavior:'instant'})"); await sleep(600); ok(`${w} rests out of sight`, !JSON.parse(await p.ev(state)).on);
  await p.ev("scrollTo({top:0,behavior:'instant'})"); await sleep(600); ok(`${w} goes on when back`, JSON.parse(await p.ev(state)).on);
  ok(`${w} no stop button, no sideways scroll`, await p.ev("!document.querySelector('.stop')&&document.documentElement.scrollWidth<=innerWidth"));
  console.log(await p.ev("document.querySelector('.lead p').textContent")); ok(`${w} no errors`, !p.log.length); if (p.log.length) console.log(p.log);
}
const p = await b.page({ media: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await p.go('http://localhost:4180/'); await sleep(1500); ok('less motion: still picture', !JSON.parse(await p.ev(state)).on);
await b.close?.(); process.exit(out.every(Boolean) ? 0 : 1);
