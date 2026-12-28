'use strict';
/* Tries the music panel with the real YouTube: electron program/test . It uses its own data folder, a normal window and a low
   volume, writes result.json and two pictures into DM_OUT, and closes by itself after about a minute and a half. */
const fs = require('fs'), path = require('path'), os = require('os');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-yt-test'), DATA = process.env.DM_DATA = path.join(OUT, 'data');
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true });
fs.writeFileSync(path.join(DATA, 'window.json'), JSON.stringify({ frame: true, resizable: true, width: 1280, height: 860, backgroundColor: '#05070f' }));
process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow, shell } = require('electron'); shell.openExternal = async u => { R.opened.push(u) };
const R = { steps: [], opened: [], console: [] }, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(R, null, 1));
app.on('web-contents-created', (e, c) => c.on('console-message', m => { if (m.level == 'error' || m.level == 'warning') R.console.push(String(m.message).slice(0, 300)) }));
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.steps.push('time is up'); save(); app.exit(1) }, 150000).unref?.();
  try {
    await W(6000); const w = BrowserWindow.getAllWindows()[0].webContents, js = s => w.executeJavaScript(s, true);
    const st = () => js('(()=>{const p=Yt.now;return p&&{st:p.st,t:+p.t.toFixed(1),d:p.d,n:p.n,a:p.a,i:p.i,c:p.c,err:p.err,live:Yt.live,vol:S.ytvol}})()');
    const until = async (f, ms) => { const e = Date.now() + ms; let s; do { s = await st(); if (s && (f(s) || s.st == 'err')) break; await W(300) } while (Date.now() < e); return s };
    const step = (n, v) => { R.steps.push([n, v]); save() }, shot = async n => fs.writeFileSync(path.join(OUT, n), (await w.capturePage()).toPNG());
    const look = () => js("claude.use('desktop').then(d=>d.yt('look')).catch(e=>'E '+e.message)"), click = a => js(`document.querySelector('.ytin [data-act=${a}]').click()`);
    const vid = (process.env.DM_VIDEOS || 'jNQXAC9IVRw,M7lc1UVf-VE,PLBCF2DAC6FFB574DE').split(',');
    await js(`S.sp=true;S.mus='yt';S.ytvol=6;S.yt=${JSON.stringify(vid.map((y, i) => ({ id: 'a' + i, k: y.length > 11 ? 'l' : 'v', y, n: '', a: '' })))};save();refresh()`);
    const play = i => js(`document.querySelectorAll('.yr [data-act=ytplay]')[${i}].click()`);
    for (const y of vid) step('info ' + y, await js(`claude.use('desktop').then(d=>d.yt('info','${y.length > 11 ? 'l' : 'v'}','${y}')).catch(e=>'E '+e.message)`));
    await play(0); step('first', await until(s => s.st == 'play' && s.t > 1, 25000)); await shot('1.png'); step('look', await look());
    await click('yttoggle'); await W(1200); step('paused', [await st(), (await look())?.playerState]); await click('yttoggle'); await W(1500); step('goes on', [await st(), (await look())?.playerState]);
    await js('A.ytjump({dataset:{v:"10"}})'); await W(1500); step('10 seconds on', [await st(), (await look())?.currentTime]);
    step('next by itself', await until(s => s.d > 100 && s.st == 'play', 25000));
    await js('S.ytvol=6;document.querySelector("[data-ytvol]").value=9;document.querySelector("[data-ytvol]").dispatchEvent(new Event("change",{bubbles:true}))'); await W(1200); step('volume 9', [(await look())?.volume, (await st())?.vol]);
    await js("document.querySelector('.ytin [data-act=mus][data-v=sp]').click()"); await W(1200); step('hidden is paused', (await look())?.playerState); await js("document.querySelector('.spin [data-act=mus][data-v=yt]').click()");
    if (vid[2]) { await W(500); await play(2); step('playlist', await until(s => s.st == 'play' && s.c > 1, 25000)); await click('ytnext'); await W(5000); step('next in the playlist', await st()); await shot('2.png') }
    step('page errors', R.console.length);
  } catch (e) { R.steps.push('CRASH ' + e.message) }
  save(); app.exit(0);
});
