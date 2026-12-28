'use strict';
/* Storage and tidying up on a real Windows: electron program/test/space.js
   Goes through C: (only reads), then moves and deletes files of its own in a folder of its own under DM_OUT.
   Own data folder. space.json and two pictures into DM_OUT, about a minute. No file names of the user are written down. */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-space'), DATA = process.env.DM_DATA = path.join(OUT, 'data'), BOX = path.join(OUT, 'Letöltés próba');
for (const d of [DATA, BOX]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }) } process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow } = require('electron'), R = {}, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'space.json'), JSON.stringify(R, null, 1));
const ps = s => execFileSync('powershell.exe', ['-NoProfile', '-Command', '[Console]::OutputEncoding=New-Object Text.UTF8Encoding $false;' + s], { encoding: 'utf8', windowsHide: true }).trim(), q = s => "'" + s.replace(/'/g, "''") + "'";
const tree = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? tree(path.join(d, e.name)).map(x => e.name + '/' + x) : [e.name]).sort();
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.late = true; save(); app.exit(1) }, 240000);
  try {
    await W(3000); const w = BrowserWindow.getAllWindows()[0]; w.focus(); const js = s => w.webContents.executeJavaScript(s, true), shot = async n => fs.writeFileSync(path.join(OUT, n), (await w.webContents.capturePage()).toPNG()), S_ = JSON.stringify;
    await js(`window.ERR=[];addEventListener('error',e=>ERR.push(e.message));addEventListener('unhandledrejection',e=>ERR.push(String(e.reason?.stack||e.reason)));0`); R.v = await js(`[VERSION,WinApp.perm]`);

    /* the whole drive, as a click does it */
    await js(`Space.start('C:\\\\');0`); const t0 = Date.now(); R.steps = [];
    while (Date.now() - t0 < 150000) { await W(1000); const x = await js(`[document.querySelector('.szp')?.textContent,!!document.querySelector('.szl'),document.querySelector('.sz .empty')?.innerText]`); if (R.steps.length < 60) R.steps.push(x[0] || ''); if (x[1] || x[2]) { R.err1 = x[2]; break } }
    R.scanSeconds = (Date.now() - t0) / 1000; R.memoryMB = ps(`(Get-Process powershell | Measure-Object WorkingSet64 -Maximum).Maximum/1MB`);
    R.root = await js(`[...document.querySelectorAll('.szr')].map(e=>/^C:\\\\(Windows|Program Files.*|ProgramData|Users|\\$Recycle.*|.*\\.sys)$/i.test(e.dataset.sz||'')||!e.dataset.sz?e.innerText.replace(/\\n/g,' | '):'-')`); await shot('storage.png');
    R.used = ps(`$d=New-Object IO.DriveInfo C;[string]($d.TotalSize-$d.TotalFreeSpace)`);
    /* one folder measured in another way */
    const F = 'C:\\Program Files'; R.same = [await js(`(async()=>{const e=[...document.querySelectorAll('.szr')].find(e=>e.dataset.sz=='C:\\\\Program Files');return e?.querySelector('.szn span')?.textContent})()`), ps(`[string]((Get-ChildItem -LiteralPath ${q(F)} -Recurse -Force -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum/1GB)`)]; save();
    await js(`document.querySelector('[data-act=szv][data-v=top]').click()`); await W(300); R.top = await js(`document.querySelectorAll('.szr').length`);
    /* what must not be deleted offers no deleting */
    R.lock = await js(`['C:\\\\Windows','C:\\\\Program Files','C:\\\\Users','C:\\\\pagefile.sys'].map(p=>Space.menuOf(p).filter(m=>m!='-'&&!m.dis).map(m=>m.n))`);

    /* tidying up, in a folder of its own that stands in for Downloads */
    const put = (n, s = n) => fs.writeFileSync(path.join(BOX, n), s); ['árvíztűrő tükör.jpg', 'a.png', 'film.mp4', 'dal.mp3', "it's.pdf", 'setup.exe', 'csomag [1].zip', 'jegyzet.xyz', 'nagy.iso', 'nagy.iso.crdownload', 'nyitva.pdf'].forEach(n => put(n));
    fs.mkdirSync(path.join(BOX, 'Képek')); fs.writeFileSync(path.join(BOX, 'Képek', 'a.png'), 'other'); R.before = tree(BOX);
    const hold = require('child_process').spawn('powershell.exe', ['-NoProfile', '-Command', `$f=[IO.File]::Open(${q(path.join(BOX, 'nyitva.pdf'))},'Open','Read','None');Start-Sleep 60`], { windowsHide: true }); await W(2500);
    await js(`(()=>{const b=PC.kit.back(),o=b.places;b.places=async()=>{const r=await o();r.known.dl=${S_(BOX)};return r}})();openWin('space',{cat:'dl'});0`); await W(2000); R.plan = await js(`document.querySelector('.sz').innerText`); await shot('tidy.png');
    await js(`document.querySelector('[data-act=sztidy]').click()`); await W(3000); R.tidied = tree(BOX); R.said = await js(`document.getElementById('toasts').innerText`);
    await js(`document.querySelector('[data-act=szundo]').click()`); await W(3000); R.undone = tree(BOX); R.said2 = await js(`document.getElementById('toasts').innerText`); R.sameAgain = S_(R.before) == S_(R.undone); R.other = fs.readFileSync(path.join(BOX, 'Képek', 'a.png'), 'utf8'); hold.kill(); save();

    /* deleting: into the bin, too big for the bin, protected */
    const big = path.join(BOX, 'big.bin'); fs.closeSync(fs.openSync(big, 'w')); ps(`fsutil sparse setflag ${q(big)} | Out-Null;$f=[IO.File]::OpenWrite(${q(big)});$f.SetLength(200GB);$f.Close()`); const sub = path.join(BOX, 'mappa'); fs.mkdirSync(sub); fs.writeFileSync(path.join(sub, 'x.txt'), 'x');
    R.bin = await js(`(async()=>{const b=PC.kit.back(),r={};for(const[k,p]of Object.entries({file:${S_(path.join(BOX, 'jegyzet.xyz'))},dir:${S_(sub)},big:${S_(big)},gone:${S_(path.join(BOX, 'nincs.txt'))},windows:'C:\\\\Windows\\\\notepad.exe'}))try{const x=await b.bin([p]);r[k]=x.n+' '+x.bad.map(y=>y.c)}catch(e){r[k]='E '+e.message}return r})()`);
    R.left = [fs.existsSync(path.join(BOX, 'jegyzet.xyz')), fs.existsSync(sub), fs.existsSync(big)];
    /* the two test items are found in the bin, and only they are taken out of it again */
    R.inBin = ps(`$n=0;foreach($i in (New-Object -ComObject Shell.Application).Namespace(10).Items()){if($i.ExtendedProperty('System.Recycle.DeletedFrom') -eq ${q(BOX)}){$n++;$p=$i.Path;$m=[IO.Path]::Combine([IO.Path]::GetDirectoryName($p),([IO.Path]::GetFileName($p) -replace '^\\$R','$I'));Remove-Item -LiteralPath $p -Recurse -Force;if($m -ne $p){Remove-Item -LiteralPath $m -Force}}};[string]$n`);
    fs.rmSync(BOX, { recursive: true, force: true }); R.end = await js(`[ERR,[...MISS]]`);
  } catch (e) { R.err = String(e.stack) }
  save(); app.quit();
});
