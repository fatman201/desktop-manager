'use strict';
/* Makes a self-contained PowerShell test of the window switcher that lies over other programs:
   node program/test/keys.ps1.js > keys.ps1, then on Windows: powershell -NoProfile -ExecutionPolicy Bypass -File keys.ps1 -Out box.png
   It opens two small windows of its own (red and blue), presses Ctrl+F1 by itself (the running app holds Ctrl+Í) and prints one JSON line. About 10 seconds.
   Only what the switcher needs is taken from src/js/running.js; the list of the user's windows is left out. */
const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/running.js'), 'utf8'), cs = /const CS=`([\s\S]*?)`;/.exec(src)[1];
const cut = s => s.split('\n'), l = cut(cs), at = l.findIndex(x => x.startsWith('public static class DmWin')), hot = l.findIndex(x => x.includes('static extern bool SetProcessDPIAware')), act = l.findIndex(x => x.startsWith('public static string Act('));
const use = l.slice(at, hot).filter(x => /static extern .* (GetForegroundWindow|RegisterHotKey|UnregisterHotKey|GetMessageW|PeekMessageW|PostThreadMessageW|GetKeyState|GetCurrentThreadId)\(|struct Msg/.test(x));
const out = [...l.slice(0, at), l[at], ...use, ...l.slice(hot, act), l[act], 'string[] a=line.Split((char)32);long v=long.Parse(a[1]);', ...l.slice(act).filter(x => /^if\(a\[0\](\.Length==2|==~i~)/.test(x)), 'return ~~;}}'].join('\n');
console.log(`param([string]$Out='box.png')
$ErrorActionPreference='Stop'
$cs=@'
${out}
'@ -replace '~',[string][char]34
$w=New-Object IO.StringWriter;$so=[Console]::Out;[Console]::SetOut([IO.TextWriter]::Synchronized($w))
$r=[ordered]@{}
try{
$t=Get-Date;Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ($cs -replace '\\r?\\n',' ');$r.compile=[int]((Get-Date)-$t).TotalMilliseconds
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type -Name K -Namespace T -MemberDefinition '[DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,UIntPtr x);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern int GetWindowLong(IntPtr h,int i);'
function Win($n,$x){"Add-Type -AssemblyName System.Windows.Forms,System.Drawing;\`$x=New-Object Windows.Forms.Form;\`$x.Text='DMTEST $n';\`$x.BackColor='$n';\`$x.StartPosition='Manual';\`$x.Left=$x;\`$x.Top=80;\`$x.Width=500;\`$x.Height=340;[void]\`$x.ShowDialog()"}
$p=@((Win 'Red' 100),(Win 'Blue' 700))|%{Start-Process powershell.exe -NoNewWindow -PassThru -ArgumentList '-NoProfile','-Command',$_}
for($i=0;$i -lt 40;$i++){Start-Sleep -Milliseconds 250;$p|%{$_.Refresh()};if(-not ($p|?{$_.MainWindowHandle -eq 0})){break}}
Start-Sleep -Milliseconds 500;$h=$p|%{$_.MainWindowHandle.ToInt64()}
function Act($s){[DmWin]::Act($s)}
function Key($k,$up){[T.K]::keybd_event($k,0,$(if($up){2}else{0}),[UIntPtr]::Zero)}
function Cut{$s=$w.ToString();[void]$w.GetStringBuilder().Clear();($s -replace '-?\\d{3,}','#' -replace '\\r?\\n',' ').Trim()}
$b=New-Object Drawing.Bitmap 96,96;$g=[Drawing.Graphics]::FromImage($b);$g.Clear('Gold');$m=New-Object IO.MemoryStream;$b.Save($m,[Drawing.Imaging.ImageFormat]::Png);$icon=[Convert]::ToBase64String($m.ToArray())
$u=[string][char]31;$data=(@((0,0x101420,0xFFFFFF,0x00FFCC,0x40FFFFFF,48,$icon -join $u),($h[0],$icon,$icon,$icon -join $u),($h[1],$icon,$icon,$icon -join $u),(0,$icon,$icon,$icon -join $u)) -join [char]30)
$r.on=Act 'k3 0 1';Start-Sleep -Milliseconds 800
$fg=[T.K]::GetForegroundWindow();Key 0x11;Key 0x70;Key 0x70 1;Start-Sleep -Milliseconds 300
$t=Get-Date;$r.paint=Act "s 2 $data";$r.ms=[int]((Get-Date)-$t).TotalMilliseconds
$x=[DmWin].GetField('box',[Reflection.BindingFlags]'NonPublic,Static').GetValue($null)
$r.moved=Act 'i 1 3';Start-Sleep -Milliseconds 400
$r.box="$($x.Bounds)";$r.visible=$x.Visible;$r.top=([T.K]::GetWindowLong($x.Handle,-20) -band 8) -ne 0;$r.sameFront=$fg -eq [T.K]::GetForegroundWindow()
$q=$x.Bounds;$i=New-Object Drawing.Bitmap $q.Width,$q.Height;[Drawing.Graphics]::FromImage($i).CopyFromScreen($q.Location,[Drawing.Point]::Empty,$q.Size);$i.Save($Out)
$k=$i.Width/3;$r.pixels=(0..2|%{$c=$i.GetPixel([int]($k*($_+.5)),[int]($i.Height*.42));"$($c.R),$($c.G),$($c.B)"}) -join ' | '
Key 0x11 1;Start-Sleep -Milliseconds 400;$r.said=Cut;$r.after=$x.Visible;$r.late=Act "s 3 $data";Start-Sleep -Milliseconds 200;$r.lateShown=$x.Visible
$r.off=Act 'k0 0 4'
}catch{$r.fail=[string]$_+' '+$_.ScriptStackTrace}
finally{try{Key 0x11 1}catch{};$p|%{try{Stop-Process -Id $_.Id -Force}catch{}};[Console]::SetOut($so)}
[Console]::Out.WriteLine(($r|ConvertTo-Json -Compress));[Environment]::Exit(0)`);
