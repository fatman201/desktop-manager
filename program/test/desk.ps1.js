'use strict';
/* Makes a self-contained PowerShell test: does our window come up when the desktop of Windows would?
   node program/test/desk.ps1.js > desk.ps1, then on Windows: powershell -NoProfile -ExecutionPolicy Bypass -File desk.ps1
   A green window of its own stands for the app. Shows the desktop as Win+D does, then puts every window back. About 15 seconds. */
const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/running.js'), 'utf8'), l = /const CS=`([\s\S]*?)`;/.exec(src)[1].split('\n');
const from = (a, b) => l.slice(l.findIndex(x => x.startsWith(a)), l.findIndex(x => x.startsWith(b)));
const out = ['using System;using System.Text;using System.Windows.Forms;using System.Runtime.InteropServices;', 'public static class DmWin{',
  ...l.filter(x => /static extern .* (IsWindow|IsWindowVisible|IsIconic|GetClassNameW|GetWindowLong|GetWindow|GetForegroundWindow|SetForegroundWindow|ShowWindowAsync|keybd_event|SendInput|FlashWindowEx)\(/.test(x)),
  l.filter(x => /static extern bool SetWindowPos/.test(x))[0], ...from('static bool Front', '[DllImport(~user32.dll~)]static extern bool SetProcessDPIAware'), ...from('delegate void Ev', 'static void Stage'),
  'public static void Start(){System.Threading.Thread t=new System.Threading.Thread(delegate(){fore=Fore;SetWinEventHook(3,3,IntPtr.Zero,fore,0,0,0);SetWinEventHook(0x16,0x16,IntPtr.Zero,fore,0,0,0);Application.Run();});t.IsBackground=true;t.Start();}',
  'public static void Home(long v){home=v;}', 'public static string At(long v){IntPtr h=new IntPtr(v),f=GetForegroundWindow();return (f==h?~app~:Desk(f)?~desktop~:~other~)+(IsIconic(h)?~ minimized~:~~);}',
  'public static bool Min(long v){return IsIconic(new IntPtr(v));}', 'public static void Show(long v,int c){ShowWindowAsync(new IntPtr(v),c);}', '}'].join('\n');
console.log(`$ErrorActionPreference='Stop'
$cs=@'
${out}
'@ -replace '~',[string][char]34
$r=[ordered]@{};$p=$null
try{
Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition ($cs -replace '\\r?\\n',' ')
$f="Add-Type -AssemblyName System.Windows.Forms,System.Drawing;\`$x=New-Object Windows.Forms.Form;\`$x.Text='DMTEST';\`$x.BackColor='Green';\`$x.WindowState='Maximized';[void]\`$x.ShowDialog()"
$open=@(Get-Process|?{$_.MainWindowHandle -ne 0}|%{$_.MainWindowHandle.ToInt64()}|?{-not [DmWin]::Min($_)})
$p=Start-Process powershell.exe -NoNewWindow -PassThru -ArgumentList '-NoProfile','-Command',$f
for($i=0;$i -lt 40 -and $p.MainWindowHandle -eq 0;$i++){Start-Sleep -Milliseconds 250;$p.Refresh()}
Start-Sleep -Milliseconds 500;$h=$p.MainWindowHandle.ToInt64();$sh=New-Object -ComObject Shell.Application
[DmWin]::Start();Start-Sleep -Milliseconds 300;$r.start=[DmWin]::At($h)
$sh.ToggleDesktop();Start-Sleep -Milliseconds 1500;$r.without=[DmWin]::At($h)
$sh.ToggleDesktop();Start-Sleep -Milliseconds 1200;$r.toggledBack=[DmWin]::At($h)
[DmWin]::Home($h);$sh.ToggleDesktop();Start-Sleep -Milliseconds 2000;$r.with=[DmWin]::At($h)
Start-Sleep -Milliseconds 600;$sh.ToggleDesktop();Start-Sleep -Milliseconds 2000;$r.again=[DmWin]::At($h)
$sh.MinimizeAll();Start-Sleep -Milliseconds 2000;$r.minimizeAll=[DmWin]::At($h)
[DmWin]::Home(0);$sh.ToggleDesktop();Start-Sleep -Milliseconds 1500;$r.off=[DmWin]::At($h)
}catch{$r.fail=[string]$_+' '+$_.ScriptStackTrace}
finally{if($p){try{Stop-Process -Id $p.Id -Force}catch{}};Start-Sleep -Milliseconds 300;$n=0;foreach($w in $open){if([DmWin]::Min($w)){[DmWin]::Show($w,4);$n++}};Start-Sleep -Milliseconds 600;$r.putBack=$n;$r.leftMinimized=@($open|?{[DmWin]::Min($_)}).Count}
[Console]::Out.WriteLine(($r|ConvertTo-Json -Compress));[Environment]::Exit(0)`);
