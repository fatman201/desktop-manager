'use strict';
/* The widgets with the real computer and the real weather: electron program/test/widgets.js
   Own data folder. widgets.json and two pictures of the page into DM_OUT, about half a minute. */
const fs = require('fs'), path = require('path'), os = require('os');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-widgets'), DATA = process.env.DM_DATA = path.join(OUT, 'data');
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true }); process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow } = require('electron'), R = {}, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'widgets.json'), JSON.stringify(R, null, 1));
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.late = true; save(); app.exit(1) }, 80000);
  try {
    await W(3500); const w = BrowserWindow.getAllWindows()[0]; w.focus(); const js = s => w.webContents.executeJavaScript(s, true), shot = async n => fs.writeFileSync(path.join(OUT, n), (await w.webContents.capturePage()).toPNG());
    R.first = await js(`(()=>{window.ERR=[];addEventListener('error',e=>ERR.push(e.message));addEventListener('unhandledrejection',e=>ERR.push(String(e.reason)));return[VERSION,WinApp.perm,document.querySelector('[data-wg=wx]')?.innerText,area()]})()`);
    /* how long each answer takes, and what the helper itself costs */
    R.raw = await js(`(async()=>{const run=async(s,l)=>{const p=Psh(s.slice(PSH_BASE.length)),o=[];try{const a=performance.now();await p.start();o.push(['start',Math.round(performance.now()-a)]);for(const x of l){await new Promise(r=>setTimeout(r,1500));const t=performance.now();const r=await p.ask(...x).catch(e=>'E '+e.message);o.push([Math.round(performance.now()-t),r.replace(/\\x1f/g,' | ').slice(0,300)])}}catch(e){o.push('E '+e.message)}p.stop();return o};
      return{stat:await run(Widgets.script.STAT,[['stat',['1']],['stat',['']],['stat',['']],['stat',['']]]),net:await run(Widgets.script.NET,[['get',['https://geocoding-api.open-meteo.com/v1/search?name=Gy%C5%91r&count=3&language=hu&format=json']],['get',['https://example.com/']]])}})()`); save();
    await js(`S.wcity=cityOf({n:'Budapest',a:'',la:47.4979,lo:19.0402});S.wgcal=S.wgnote=S.wgmus=true;save();refresh()`); await W(9000);
    R.cards = await js(`Object.fromEntries([...document.querySelectorAll('.wg')].map(e=>[e.dataset.wg,e.innerText]))`); R.line = await js(`document.querySelector('.wxl')?.innerText`); await shot('desk.png');
    await js(`openWin('settings',{cat:'wid'});(()=>{const i=document.querySelector('[data-wgq]');i.value='Szeged';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await W(3500);
    R.found = await js(`document.querySelector('.wfound').innerText`); await js(`document.querySelector('.wfound button')?.click()`); await W(4000); R.pc = await js(`document.querySelector('[data-wg=pc]').innerText`); R.city = await js(`[S.wcity,document.querySelector('[data-wg=wx]').innerText,ERR,[...MISS]]`); await shot('settings.png');
  } catch (e) { R.err = String(e.stack) }
  save(); app.quit();
});
