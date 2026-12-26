// One picture of every scene in the opening. node scenes.mjs <profile> <folder> <width> <height> [path] [seconds into the scene]
import { writeFileSync } from 'node:fs';
import { launch, sleep } from './cdpg.mjs';
const [, , prof, dir, w, h, path = '', into = '1.9'] = process.argv;
const b = await launch(9551, prof), p = await b.page({ w: +w, h: +h, mobile: +w < 700 });
await p.go('http://localhost:4180/' + path.replace('en', '')); console.log('film starts after', await p.until("document.querySelector('video').currentTime>.2"), 'ms');
for (let i = 0; i < 12; i++) {
  await p.ev(`(async()=>{const v=document.querySelector('video');v.pause();v.currentTime=${i * 2.5 + +into};await new Promise(r=>v.addEventListener('seeked',r,{once:true}));tell(v.currentTime)})()`); await sleep(350);
  const { data } = await p.s('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); writeFileSync(`${dir}/${w}_${String(i).padStart(2, '0')}.jpg`, Buffer.from(data, 'base64'));
}
console.log(p.log.join('\n') || 'no errors'); b.close(); await sleep(1200); process.exit(0);
