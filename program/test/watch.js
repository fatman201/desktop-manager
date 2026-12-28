'use strict';
/* Clipboard history, screen time and an alarm on a real Windows: electron program/test/watch.js
   Own data folder. watch.json and a picture into DM_OUT, about a minute. It puts texts of its own on the clipboard and then
   puts back the text that was there; when a picture or files are there, that part is left out. Nothing of the user is written down. */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-watch'), DATA = process.env.DM_DATA = path.join(OUT, 'data');
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true });
const WIN = process.platform == 'win32', KEEP = path.join(OUT, 'keep'), ps = s => WIN ? execFileSync('powershell.exe', ['-NoProfile', '-STA', '-Command', 'Add-Type -AssemblyName System.Windows.Forms;$C=[Windows.Forms.Clipboard];' + s], { encoding: 'utf8', windowsHide: true }).trim() : ''; process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow, clipboard } = require('electron'), R = {}, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'watch.json'), JSON.stringify(R, null, 1));
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.late = true; save(); app.exit(1) }, 150000); let was = null;
  try {
    await W(3500); const w = BrowserWindow.getAllWindows()[0]; w.focus(); const js = s => w.webContents.executeJavaScript(s, true), shot = async n => fs.writeFileSync(path.join(OUT, n), (await w.webContents.capturePage()).toPNG());
    await js(`window.ERR=[];addEventListener('error',e=>ERR.push(e.message));addEventListener('unhandledrejection',e=>ERR.push(String(e.reason?.stack||e.reason)));0`); R.v = await js(`[VERSION,WinApp.perm,Watch.on]`);
    for (let i = 0; i < 15 && !await js('Watch.on'); i++) await W(1000); R.started = await js('Watch.on');
    const list = () => js(`Clip.list.map(x=>[x.t.length>60?x.t.length:x.t,x.s?1:0])`), fine = WIN && ps(`$d=$C::GetDataObject();if(-not $d -or $C::ContainsImage() -or $C::ContainsFileDropList() -or @($d.GetFormats()).Count -and -not $C::ContainsText()){'no'}else{[IO.File]::WriteAllText('${KEEP}.txt',$C::GetText());if($d.GetDataPresent('HTML Format')){[IO.File]::WriteAllText('${KEEP}.html',[string]$d.GetData('HTML Format'))};'ok'}`) == 'ok';
    if (fine) {
      was = true; await clipboard.writeText('dm-old'); await js(`S.clip=true;save();Watch.sync()`); await W(3500); R.clip0 = await list();
      await clipboard.writeText('árvíztűrő tükörfúrógép\nmásodik sor 😀'); await W(2600); await clipboard.writeText('x'.repeat(40000)); await W(2600); await clipboard.writeText('y'.repeat(60000)); await W(2600); R.clip = await list();
      R.exact = await js(`Clip.list.some(x=>x.t=='árvíztűrő tükörfúrógép\\nmásodik sor 😀')`);
      /* what a password manager does */
      ps(`$d=New-Object Windows.Forms.DataObject;$d.SetText('dm-secret');$d.SetData('ExcludeClipboardContentFromMonitorProcessing',$false,(New-Object IO.MemoryStream (,[byte[]](1,0,0,0))));[Windows.Forms.Clipboard]::SetDataObject($d,$true)`); await W(2600); R.secretOnBoard = await clipboard.readText() == 'dm-secret'; R.secretKept = await js(`Clip.list.some(x=>x.t=='dm-secret')`);
      w.focus(); await js(`openWin('clip');0`); await W(300); await js(`document.querySelector('.clr:last-child [data-act=clcopy]').click()`); await W(700); R.copied = (await clipboard.readText()).replace(/\r\n/g, '\n') == 'árvíztűrő tükörfúrógép\nmásodik sor 😀'; R.once = await js(`Clip.list.filter(x=>/^árv/.test(x.t)).length`); await shot('clip.png'); await js(`S.clip=false;save()`);
    } else R.clip = 'left out'; save();
    /* the program in front, then this window put away while an alarm comes due */
    const s0 = await js(`Object.values(Use.data.d[T()]?.a||{}).reduce((a,x)=>a+x,0)`); await W(12000); R.use = await js(`[Object.keys(Use.data.d[T()]?.a||{}).length,Object.values(Use.data.d[T()]?.a||{}).reduce((a,x)=>a+x,0)-${s0},Object.keys(Use.data.d[T()]?.a||{}).filter(k=>/electron|desktop/.test(k)),Use.data.n.electron]`);
    await js(`window.TK=[];const o=Tmr.tick;(()=>{const w=new Worker('js/tick.js');w.onmessage=()=>TK.push(Date.now())})();S.tmvol=15;S.alm=[{id:'aa',t:'07:00',n:'Teszt',d:[],on:true,at:Date.now()+9000,z:0}];S.tmr=[{id:'tt',n:'Tea',ms:6000,end:Date.now()+6000,left:0}];save();0`); w.minimize(); await W(12500);
    R.ring = await js(`[Tmr.ringing,document.hidden,S.log.length,$('ring').innerText,TK.length,Math.max(...TK.slice(1).map((x,i)=>x-TK[i]))]`); w.restore(); w.focus(); await W(1200); await shot('ring.png'); await js(`document.querySelector('#ring [data-act=tmstop]').click();document.querySelector('#ring [data-act=tmstop]').click()`); R.quiet = await js(`[Tmr.ringing,$('ring').open]`);
    await js(`openWin('use');0`); await W(500); await shot('use.png'); if (WIN) R.memoryMB = ps(`[string](Get-CimInstance Win32_Process -Filter 'ParentProcessId=${process.pid}' | Where-Object {$_.Name -eq 'powershell.exe'} | ForEach-Object {[math]::Round($_.WorkingSetSize/1MB)})`); R.end = await js(`[ERR,[...MISS]]`);
  } catch (e) { R.err = String(e.stack) }
  if (was) try { ps(`$x=[IO.File]::ReadAllText('${KEEP}.txt');if($x){$d=New-Object Windows.Forms.DataObject;$d.SetText($x);if([IO.File]::Exists('${KEEP}.html')){$d.SetData('HTML Format',[IO.File]::ReadAllText('${KEEP}.html'))};$C::SetDataObject($d,$true)}else{$C::Clear()}`); R.putBack = await clipboard.readText() == fs.readFileSync(KEEP + '.txt', 'utf8').replace(/^\uFEFF/, '') } catch (e) { R.err2 = String(e) }
  for (const x of ['.txt', '.html']) fs.rmSync(KEEP + x, { force: true }); save(); app.quit();
});
