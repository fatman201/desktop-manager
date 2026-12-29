'use strict';
/* Makes a self-contained PowerShell test of the shortcut that works in every program:
   node program/test/keys.ps1.js > keys.ps1, then on Windows: powershell -NoProfile -ExecutionPolicy Bypass -File keys.ps1
   It opens two small windows of its own, presses Ctrl+Tab a few times and prints one JSON line. About 15 seconds. */
const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/running.js'), 'utf8'), cs = /const CS=`([\s\S]*?)`;/.exec(src)[1];
console.log(`$ErrorActionPreference='Stop'
$cs=@'
${cs}
'@ -replace '~',[string][char]34
$w=New-Object IO.StringWriter;$so=[Console]::Out;$sy=[IO.TextWriter]::Synchronized($w);[Console]::SetOut($sy)
$r=[ordered]@{}
try{
$t0=Get-Date;Add-Type -TypeDefinition ($cs -replace '\\r?\\n',' ');$r.compile=[int]((Get-Date)-$t0).TotalMilliseconds
Add-Type -Name K -Namespace T -MemberDefinition '[DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,UIntPtr x);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();'
$f="Add-Type -AssemblyName System.Windows.Forms;`+'`'+`$x=New-Object Windows.Forms.Form;`+'`'+`$x.Text='DMTEST';`+'`'+`$x.Width=300;`+'`'+`$x.Height=160;`+'`'+`$x.StartPosition='CenterScreen';[void]`+'`'+`$x.ShowDialog()"
$p=1..2|%{Start-Process powershell.exe -NoNewWindow -PassThru -ArgumentList '-NoProfile','-Command',$f}
$all=@();for($i=0;$i -lt 40 -and $all.Count -lt 2;$i++){Start-Sleep -Milliseconds 250;$all=@([DmWin]::List() -split [char]30|?{$_ -like '*DMTEST'}|%{($_ -split [char]31)[0]})}
$h=$all[0];$o=$all[1];$n=0
function Act($c,$id){$script:n++;[DmWin]::Act("$c $id $($script:n)")}
function Key($k,$up){[T.K]::keybd_event($k,0,$(if($up){2}else{0}),[UIntPtr]::Zero)}
function Cut{$s=$w.ToString();[void]$w.GetStringBuilder().Clear();(($s -replace "\\r?\\n",' ') -replace $h,'HOME' -replace $o,'OTHER').Trim()}
function Fg{$x=[string][T.K]::GetForegroundWindow().ToInt64();if($x -eq $h){'HOME'}elseif($x -eq $o){'OTHER'}else{'else'}}
$r.on=(Act 'k1' $h).Split(' ')[-1]
[void](Act 'f' $o);Start-Sleep -Milliseconds 400;$r.start=Fg;[void](Cut)
Key 0x11;Key 9;Key 9 1;Start-Sleep -Milliseconds 30;Key 0x11 1;Start-Sleep -Milliseconds 500;$r.quick=Cut;$r.quickFront=Fg
[void](Act 'f' $o);Start-Sleep -Milliseconds 400
Key 0x11;Key 9;Key 9 1;Start-Sleep -Milliseconds 900;$r.holdFront=Fg;Key 9;Key 9 1;Start-Sleep -Milliseconds 200;Key 0x10;Key 9;Key 9 1;Key 0x10 1;Start-Sleep -Milliseconds 300;$r.stillHeld=-not ($w.ToString() -match 'U');Key 0x11 1;Start-Sleep -Milliseconds 400;$r.hold=Cut
$r.back=Act 'f' $o;Start-Sleep -Milliseconds 300;$r.backFront=Fg
foreach($k in 2,3){$a=(Act "k$k" $h).Split(' ')[-1];$v=if($k -eq 2){0xE2}else{0x70};[void](Cut);Key 0x11;Key $v;Key $v 1;Start-Sleep -Milliseconds 30;Key 0x11 1;Start-Sleep -Milliseconds 400;$r["k$k"]=$a+' '+(Cut)}
$r.off=(Act 'k0' $h).Split(' ')[-1];Key 0x11;Key 9;Key 9 1;Key 0x11 1;Start-Sleep -Milliseconds 400;$r.afterOff=Cut
}catch{$r.fail=[string]$_}
finally{try{Key 0x11 1;Key 0x10 1}catch{};$p|%{try{Stop-Process -Id $_.Id -Force}catch{}};[Console]::SetOut($so)}
[Console]::Out.WriteLine(($r|ConvertTo-Json -Compress))`);
