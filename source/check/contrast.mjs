// Worst contrast of the opening's white text in every scene, measured on the page with the text hidden. node contrast.mjs <profile> <port> <width> <height> [path]
import { launch, sleep } from './cdpg.mjs';
const [, , prof, port, w, h, path = ''] = process.argv;
const b = await launch(+port, prof), p = await b.page({ w: +w, h: +h, mobile: +w < 700 }), out = [];
await p.go('http://localhost:4180/' + path); await p.until("document.querySelector('video').currentTime>.2");
await p.ev("document.head.insertAdjacentHTML('beforeend','<style>.card p,.card svg,.lead h1,.lead p,.trace{visibility:hidden!important}</style>')");
for (let i = 0; i < 12; i++) {
  const box = JSON.parse(await p.ev(`(async()=>{const v=document.querySelector('video');v.pause();v.currentTime=${i * 2.5 + 1.2};await new Promise(r=>v.addEventListener('seeked',r,{once:true}));tell(v.currentTime);return JSON.stringify(['.card b','.card .small','.card .place','.lead h1','.lead p'].map(s=>{const e=document.querySelector(s),g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}).concat([[innerWidth,document.documentElement.scrollWidth,0,0]]))})()`));
  await sleep(400); const { data } = await p.s('Page.captureScreenshot', { format: 'png' });
  const r = JSON.parse(await p.ev(`(async()=>{const im=new Image();im.src='data:image/png;base64,${data}';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const f=(v)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};return JSON.stringify(${JSON.stringify(box.slice(0, 5))}.map(([l,t,w,h])=>{const d=x.getImageData(l,t,Math.max(1,w),Math.max(1,h)).data,L=[];for(let i=0;i<d.length;i+=16)L.push(.2126*f(d[i])+.7152*f(d[i+1])+.0722*f(d[i+2]));L.sort((a,b)=>a-b);return +(1.05/(L[Math.floor(L.length*.98)]+.05)).toFixed(1)}))})()`));
  const card = box[0], inside = box.slice(0, 5).every(([l, , ww]) => l >= 0 && l + ww <= +w); out.push([i, ...r, inside ? '' : 'OUTSIDE', box[5][1] > box[5][0] ? 'SCROLLS' : ''].join(' '));
}
console.log(`${w} ${path || 'en'}: scene, reading, detail, place, headline, line below\n` + out.join('\n')); b.close(); await sleep(1200); process.exit(0);
