/* Writes a test for the PC: reads the icons of programs the way js/own.js does and says how they came out.
   node icons.ps1.js > icons.ps1. Changes nothing on the computer. */
const s=require('fs').readFileSync(__dirname+'/../../src/js/own.js','utf8'),ic=/const IC=String\.raw`([\s\S]*?)`;/.exec(s)[1];
console.log(`$ErrorActionPreference='Stop'
$sw=[Diagnostics.Stopwatch]::StartNew()
${ic}
Add-Type -AssemblyName System.Drawing
'ready '+$sw.ElapsedMilliseconds+' ms'
function Look($label,$l){$sw.Restart();try{$r=Run (@('1','icon')+$l)}catch{$label+': ERROR '+$_.Exception.Message;return};$ms=$sw.ElapsedMilliseconds;if(-not $r){$label+': no icon, '+$ms+' ms';return}
$m=New-Object IO.MemoryStream (,[Convert]::FromBase64String($r));$b=New-Object Drawing.Bitmap $m;$x0=999;$x1=-1;$y0=999;$y1=-1;$n=0;$half=0;$c=@(0,0,0)
for($y=0;$y -lt $b.Height;$y+=4){for($x=0;$x -lt $b.Width;$x+=4){$p=$b.GetPixel($x,$y);if($p.A -gt 40){$n++;if($p.A -lt 215){$half++};$c[0]+=$p.R;$c[1]+=$p.G;$c[2]+=$p.B;if($x -lt $x0){$x0=$x};if($x -gt $x1){$x1=$x};if($y -lt $y0){$y0=$y};if($y -gt $y1){$y1=$y}}}}
$top=0;$bot=0;for($x=0;$x -lt $b.Width;$x+=4){for($y=0;$y -lt $b.Height/2;$y+=4){if($b.GetPixel($x,$y).A -gt 40){$top++}};for($y=[int]($b.Height/2);$y -lt $b.Height;$y+=4){if($b.GetPixel($x,$y).A -gt 40){$bot++}}}
$n=[Math]::Max(1,$n);$label+': '+$b.Width+'x'+$b.Height+' box '+$x0+','+$y0+'-'+$x1+','+$y1+' filled '+$n+' half '+$half+' top/bottom '+$top+'/'+$bot+' color '+[int]($c[0]/$n)+','+[int]($c[1]/$n)+','+[int]($c[2]/$n)+' png '+$r.Length+' '+$ms+' ms'}
Look 'notepad file' @('%windir%\\system32\\notepad.exe','','','')
Look 'nothing' @('','','No such program 123','')
Look 'broken path' @('C:\\nothing\\here.exe','','','')
foreach($n in 'Discord','Steam','Google Chrome','Spotify','Visual Studio Code','Microsoft Edge','Claude','Desktop Manager',('Sz'+[char]225+'mol'+[char]243+'g'+[char]233+'p'),'Calculator',('G'+[char]233+'ph'+[char]225+'z'),'Settings','Microsoft Store'){Look ('name '+$n) @('','',$n,'')}
foreach($e in @(Get-Process|Where-Object{$_.MainWindowTitle -and $_.ProcessName -notmatch '^(ApplicationFrameHost|TextInputHost|powershell)$'}|ForEach-Object{$_.ProcessName}|Sort-Object -Unique)){Look ('running '+$e) @('',$e,'','')}
foreach($q in 'discord','steam','spotify'){Look ('link '+$q) @('','','',$q)}`);
