'use strict';
/* Game mode and the volume of each program on a real Windows: electron program/test/game.js
   Own data folder. game.json and pictures into DM_OUT, about a minute and a half. A second copy of Electron plays the game: once in a
   window but inside a folder steamapps\common, once over the full screen. Of the volumes only this program's own is changed, and put back. */
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-game'), DATA = process.env.DM_DATA = path.join(OUT, 'data'), WIN = process.platform == 'win32';
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true }); process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow } = require('electron'), R = {}, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'game.json'), JSON.stringify(R, null, 1));
/* the same files under another name, without a copy where the disk allows it */
const DIST = path.dirname(process.execPath), twin = (to, exe) => { const go = (a, b) => { fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a, { withFileTypes: true })) { const x = path.join(a, f.name), y = path.join(b, f.name == path.basename(process.execPath) ? exe : f.name); if (f.isDirectory()) go(x, y); else try { fs.linkSync(x, y) } catch (e) { fs.copyFileSync(x, y) } } }; process.noAsar = true; go(DIST, to); process.noAsar = false; return path.join(to, exe) };
const toy = path.join(OUT, 'toy'); fs.mkdirSync(toy, { recursive: true }); fs.writeFileSync(path.join(toy, 'package.json'), '{"name":"toy","main":"m.js"}');
fs.writeFileSync(path.join(toy, 'm.js'), `const{app,BrowserWindow}=require('electron');app.setPath('userData',process.env.TOY_DATA);app.whenReady().then(()=>{const w=new BrowserWindow(process.env.TOY_FULL?{fullscreen:true,frame:false,backgroundColor:'#123'}:{width:700,height:450,backgroundColor:'#123'});w.show();w.focus();setTimeout(()=>app.quit(),+process.env.TOY_MS)})`);
const play = (exe, full, ms) => { const p = spawn(exe, [toy], { env: { ...process.env, TOY_DATA: path.join(OUT, 'toydata'), TOY_FULL: full ? '1' : '', TOY_MS: String(ms) }, stdio: 'ignore' }); return new Promise(r => { p.on('exit', r); p.on('error', e => { R.toyErr = String(e); r() }) }) };
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.late = true; save(); app.exit(1) }, 200000);
  try {
    await W(3500); const w = BrowserWindow.getAllWindows()[0]; w.focus(); const js = s => w.webContents.executeJavaScript(s, true), shot = async n => fs.writeFileSync(path.join(OUT, n), (await w.webContents.capturePage()).toPNG());
    await js(`window.ERR=[];addEventListener('error',e=>ERR.push(e.message));addEventListener('unhandledrejection',e=>ERR.push(String(e.reason?.stack||e.reason)));0`);
    for (let i = 0; i < 15 && !await js('Watch.on'); i++) await W(1000); R.v = await js(`[VERSION,WinApp.perm,Watch.on]`);
    /* volumes: a tone too quiet to hear makes this program appear */
    await js(`window.AC=new AudioContext();const o=AC.createOscillator(),g=AC.createGain();g.gain.value=.0005;o.connect(g).connect(AC.destination);o.start();openWin('vol');0`); await W(7000);
    const own = () => js(`(x=>x&&[x.v,x.q,x.on])(Mixer.list?.find(x=>/^electron$/.test(x.k)))`); R.vol = await js(`[(Mixer.list||[]).length,(Mixer.list||[]).slice(0,1).map(x=>[x.n.length>0,x.v,x.q])]`); const v0 = R.own0 = await own(); await shot('volume.png');
    if (v0 && WIN) {
      const drag = v => js(`(e=>{e.value=${v};e.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('[data-mxs=electron]'))`), mute = () => js(`document.querySelector('[data-mx=electron] [data-act=mxmute]').click()`);
      for (const v of [90, 70, 50, 37]) { await drag(v); await W(60) } await W(3500); R.own37 = await own(); await mute(); await W(3500); R.ownMuted = await own(); await mute(); await W(2500); R.ownBack = await own(); await drag(v0[0]); await W(3000); if (v0[1]) await mute(); await W(1500); R.ownEnd = await own();
      /* the main volume is set to what it is already */
      R.main = await js(`(async()=>{const a=Mixer.list[0].v;const e=document.querySelector('[data-mxs="#all"]');e.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,3500));return Mixer.list[0].v==a})()`);
    }
    await js(`AC.close();closeWin(S.wins.find(w=>w.app=='vol').id);0`); save();
    /* games */
    const pr = () => os.getPriority(process.pid), look = () => js(`[Game.on,Game.still,Game.low,Game.quiet,document.hasFocus(),S.gms.map(g=>g.e)]`); R.before = [await look(), pr()];
    if (WIN) {
      const a = twin(path.join(OUT, 'steamapps', 'common', 'dmgame'), 'dmgame.exe'), b = twin(path.join(OUT, 'plain'), 'dmfull.exe');
      let end = play(a, false, 11000); await W(9500); R.folder = [await look(), pr()]; await js(`$('toasts').innerHTML='';notify('Reminder',{});0`); R.held = await js(`$('toasts').childElementCount`); await end;
      w.focus(); await W(3000); R.shortly = [await look(), pr()]; await W(21000); R.after = [await look(), pr(), await js(`$('toasts').innerText`)]; await shot('after.png');
      end = play(b, true, 11000); await W(9500); R.full = [await look(), pr()]; await end; w.focus(); await W(23500); R.after2 = [await look(), pr()];
      /* an ordinary window is no game */
      end = play(b, false, 8000); await js(`S.gms=S.gms.filter(g=>g.e!='dmfull');save();0`); await W(7000); R.window = await look(); await end; w.focus(); await W(1000);
    }
    await js(`openWin('game');0`); await W(600); await shot('game.png'); R.end = await js(`[ERR,[...MISS]]`);
  } catch (e) { R.err = String(e.stack) }
  save(); app.quit();
});
