'use strict';
/* The Recycle Bin in the Trash window on a real Windows: electron program/test/bin.js
   Only reads: how many things are in it and how large they are. It NEVER empties the bin.
   Own data folder. bin.json and two pictures into DM_OUT, under a minute. No file names of the user are written down. */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-bin'), DATA = process.env.DM_DATA = path.join(OUT, 'data');
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true }); process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow } = require('electron'), R = {}, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'bin.json'), JSON.stringify(R, null, 1));
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.late = true; save(); app.exit(1) }, 90000);
  try {
    await W(3000); const w = BrowserWindow.getAllWindows()[0]; w.focus(); const js = s => w.webContents.executeJavaScript(s, true), shot = async n => fs.writeFileSync(path.join(OUT, n), (await w.webContents.capturePage()).toPNG());
    await js(`window.ERR=[];addEventListener('error',e=>ERR.push(e.message));addEventListener('unhandledrejection',e=>ERR.push(String(e.reason?.stack||e.reason)));0`); R.v = await js(`[VERSION,WinApp.perm]`);
    /* emptying is switched off for the whole test */
    await js(`PC.kit.back().binempty=async()=>{throw new Error('off')};0`);
    const t0 = Date.now(); R.look = await js(`PC.kit.back().binlook().catch(e=>'ERROR '+(e.code||e.message))`); R.ms = Date.now() - t0;
    R.shell = execFileSync('powershell.exe', ['-NoProfile', '-Command', `$i=(New-Object -ComObject Shell.Application).Namespace(10).Items();[string]$i.Count`], { encoding: 'utf8', windowsHide: true }).trim();
    await js(`openWin('files',{dir:'trash'});0`); await W(2500); R.text = await js(`document.querySelector('.tbs')?.innerText`); await shot('trash.png');
    await js(`document.querySelector('[data-act=tbwin]').click();0`); await W(2500); R.asks = await js(`document.getElementById('dlg').open?document.getElementById('dlg').innerText:document.getElementById('toasts').innerText`); await js(`document.getElementById('dlg').close();0`);
    await js(`document.querySelector('#bar .obg').click();0`); await W(1200); R.only = await js(`[!!document.getElementById('only'),getComputedStyle(document.getElementById('bar')).visibility]`); await shot('only.png'); await js(`onlyBg(false);0`);
    R.errors = await js(`ERR`);
  } catch (e) { R.fail = String(e.stack || e) }
  save(); app.exit(0)
});
