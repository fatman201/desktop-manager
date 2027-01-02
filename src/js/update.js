'use strict';
/* =====================================================================
   UPDATE: tells that a new version of the program is there, and starts
   the program again with one button.

   The program itself (program/app/update.js) looks for updates after its
   start and every 3 hours, but says nothing. This part looks more often,
   gets the files at once, puts them where the program expects them, and
   offers the restart. The program checks every file again before use.

   The address may give an older list for some minutes. A version that the
   program has got already is offered even then.

   EXE is switched on by program/build.py: only the installed program has
   something to update. In a browser the button shows a sample.
   ===================================================================== */
const EXE=false;
const Upd=(()=>{
 const PS=String.raw`Add-Type -AssemblyName System.Net.Http;[Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor 3072;
$c=New-Object Net.Http.HttpClient;$c.Timeout=[TimeSpan]::FromSeconds(40);$web='https://raw.githubusercontent.com/fatman201/desktop-manager/main/update/';
$own=$(if($env:DM_DATA){$env:DM_DATA}else{Join-Path $env:APPDATA 'Desktop Manager'});$dir=Join-Path $own 'pages';$state=Join-Path $dir 'state.json';$utf=New-Object Text.UTF8Encoding $false;
function Load($p){$b=$c.GetByteArrayAsync($web+$p).GetAwaiter().GetResult();if($b.Length -gt 8000000){throw 'large'};,$b};
function Sha($b){$h=[Security.Cryptography.SHA256]::Create();try{([BitConverter]::ToString($h.ComputeHash($b)) -replace '-','').ToLower()}finally{$h.Dispose()}};
function State{try{[IO.File]::ReadAllText($state)|ConvertFrom-Json}catch{$null}};
function Newer($a,$b){([version]$a).CompareTo([version]$b) -gt 0};
function Get2($now){if(-not (Test-Path -LiteralPath $own)){throw 'missing'};$m=$utf.GetString((Load 'update.json'))|ConvertFrom-Json;$n=[string]$m.version;if($n -notmatch '^\d+(\.\d+){1,2}$'){throw 'list'};
$s=State;$bad=@();if($s -and $s.bad){$bad=@($s.bad)};$has='';if($s -and [string]$s.use -match '^\d+(\.\d+){1,2}$' -and (Newer $s.use $now) -and -not ($bad -contains $s.use) -and (Test-Path -LiteralPath (Join-Path (Join-Path $dir $s.use) 'files.json'))){$has=[string]$s.use};
if($has -and -not (Newer $n $has)){return ('ready'+$u+$has)};if(-not (Newer $n $now)){return 'none'};if($bad -contains $n){return 'none'};if([int]$m.shell -gt 1){return ('shell'+$u+$n)};
$to=Join-Path $dir $n;if($s -and $s.use -eq $n -and (Test-Path -LiteralPath (Join-Path $to 'files.json'))){return ('ready'+$u+$n)};
$l=@($m.files.PSObject.Properties);if($l.Count -gt 80 -or -not ($l|Where-Object{$_.Name -eq 'index.html'})){throw 'list'};
$new=Join-Path $dir ($n+'.new');if(Test-Path -LiteralPath $new){Remove-Item -LiteralPath $new -Recurse -Force};
foreach($f in $l){if($f.Name -notmatch '^(index\.html|(js|css|fonts)/[\w.-]+\.(js|css|woff2))$' -or $f.Value -notmatch '^[0-9a-f]{64}$'){throw 'list'};$b=Load ('page/'+$f.Name);if((Sha $b) -ne $f.Value){throw 'damaged'};
$p=Join-Path $new $f.Name;[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($p));[IO.File]::WriteAllBytes($p,$b)};
[IO.File]::WriteAllText((Join-Path $new 'files.json'),(ConvertTo-Json $m.files -Compress),$utf);
if(Test-Path -LiteralPath $to){Remove-Item -LiteralPath $to -Recurse -Force};Move-Item -LiteralPath $new -Destination $to;
$t=$state+'.new';[IO.File]::WriteAllText($t,(ConvertTo-Json @{use=$n;bad=@($bad)} -Compress),$utf);Move-Item -LiteralPath $t -Destination $state -Force;('ready'+$u+$n)};
function Run($a){switch($a[1]){'get'{if($a[2] -notmatch '^\d+(\.\d+){1,2}$'){throw 'list'};return (Get2 $a[2])}'pid'{return [string](Get-CimInstance Win32_Process -Filter ('ProcessId='+$PID)).ParentProcessId}default{throw 'unknown'}}};`;
 let state='',next='',busy=false,going=false,told='';const ask=async(op,...a)=>{const p=Psh(PS+PSH_LOOP);try{return await p.ask(op,a,300000)}finally{p.stop()}};
 const WHY={list:'The update could not be read.',damaged:'The new version is just being put online. Try again in a few minutes.',missing:'The folder of the program was not found.',shell:'This version needs a new installer.'};
 function show(){drawBar();S.wins.filter(w=>w.app=='settings').forEach(drawBody)}
 function offer(){told=next;toast(EXE?t('Version {n} is ready. It takes a few seconds.',{n:next}):t('Sample: this is how the program tells you about a new version.'),{title:t('Update'),stay:true,kind:'upd',acts:[{n:t('Update and restart'),p:1,f:restart},{n:t('Later'),f(){}}]})}
 /* by: the person pressed the button, so there is always an answer */
 async function look(by){if(!EXE){if(by){state='ready';next=VERSION;show();offer()}return}if(busy||!WinApp.on)return;/* one that waits for the restart stays; asked by hand, a still newer one takes its place */const had=state=='ready'?next:'';if(had&&!by)return;busy=true;state='look';show();
  try{const[r,n]=(await ask('get',VERSION)).split('\x1f');next=n||'';state=r=='ready'?'ready':r=='shell'?'shell':'new'}catch(e){if(had){state='ready';next=had}else{state=WHY[e.code]?e.code:'net';if(by)say(text())}}busy=false;show();if(state=='ready'&&(by||told!=next))offer();else if(by&&state=='new')say(text())}
 /* a small process outside this program waits for its end and opens it again; it finds the program by its number, so no path goes into the command */
 async function restart(){if(going)return;if(SCR)return Screens.send(0,'update');if(PC.busy)return say(t('Files are still being worked on. Restart when that is ready.'));going=true;show();try{save();if(!EXE)return location.reload();const id=await ask('pid');if(!/^\d+$/.test(id))throw Error('pid');await Screens.close();
   const c=`$p=Get-Process -Id ${id} -ErrorAction Stop;$f=$p.Path;if($f -notmatch '\\.exe$'){exit};[void]$p.CloseMainWindow();if(-not $p.WaitForExit(20000)){exit};Start-Sleep -Milliseconds 700;Start-Process -FilePath $f`;
   WinApp.desk.childProcess.exec(`start "" /b powershell.exe -NoProfile -NonInteractive -Command "${c}" <nul >nul 2>&1`)?.catch?.(()=>{});setTimeout(()=>window.close(),9000);setTimeout(()=>{going=false;show()},30000)}
  catch(e){going=false;show();toast(t('It could not restart by itself. Close it with Alt+F4 and open it again: the new version starts then.'),{title:t('Update'),stay:true,kind:'upd'})}}
 const text=()=>!EXE&&!state?t('Shows how the program updates. A browser always has the newest version.'):going?t('Restarting…'):state=='look'?t('Looking for a new version…'):state=='ready'?t('Version {n} is ready. It takes a few seconds.',{n:next}):state=='new'?t('You have the newest version.'):state=='net'?t('The update could not be reached. Check the internet connection.'):WHY[state]?t(WHY[state]):t('Looks for updates by itself, too.');
 const row=()=>`<p class="mute small">${esc(text())}</p><div>${state=='ready'?`<button class="p" data-act="updgo" ${going?'disabled':''}>${ic('restart')}${t('Update and restart')}</button>`:`<button data-act="updlook" ${busy?'disabled':''}>${ic('restart')}${t('Look for updates')}</button>`}</div>`;
 const bar=()=>state=='ready'&&!SCR?`<button class="ic upd" data-act="updgo" aria-label="${t('Update and restart')}">${ic('restart')}</button>`:'';
 if(EXE&&!SCR){setTimeout(look,40000);setInterval(()=>Game.on||look(),12e5)}
 if(!SCR)Screens.hear('update',()=>look(true));
 return{row,bar,look,script:()=>PSH_BASE+PS+PSH_LOOP,acts:{updlook:()=>look(true),updgo:()=>restart()},get state(){return state}}
})();
