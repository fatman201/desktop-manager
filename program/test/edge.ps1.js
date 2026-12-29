'use strict';
/* Makes a self-contained PowerShell test: does our taskbar come up at the edge of the screen, and does the hidden one of Windows stay away?
   node program/test/edge.ps1.js > edge.ps1, then on Windows: powershell -NoProfile -ExecutionPolicy Bypass -File edge.ps1 -Out bar.png
   Two small windows of its own; it moves the mouse to the bottom edge and back. About 15 seconds. */
const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/running.js'), 'utf8'), l = /const CS=`([\s\S]*?)`;/.exec(src)[1].split('\n');
const at = l.findIndex(x => x.startsWith('public class DmBox:DmPop')), run = `public static class DmRun{
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)]static extern int GetClassNameW(IntPtr h,StringBuilder s,int n);
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)]static extern IntPtr FindWindowW(string c,string n);
[DllImport(~user32.dll~)]static extern bool GetWindowRect(IntPtr h,out Rectangle r);
[DllImport(~user32.dll~)]static extern bool SetProcessDPIAware();
[DllImport(~user32.dll~)]static extern bool SetForegroundWindow(IntPtr h);
[DllImport(~user32.dll~)]public static extern IntPtr GetForegroundWindow();
[DllImport(~user32.dll~)]static extern uint SendInput(uint n,byte[] i,int s);
[DllImport(~user32.dll~)]public static extern void mouse_event(uint f,int x,int y,int d,UIntPtr e);
public static DmBar bar;public static DmEdge rim;public static string said=~~;
static bool Desk(IntPtr h){StringBuilder c=new StringBuilder(80);GetClassNameW(h,c,80);string z=c.ToString();return z==~Progman~||z==~WorkerW~;}
public static void Start(){System.Threading.Thread t=new System.Threading.Thread(delegate(){SetProcessDPIAware();bar=new DmBar();rim=new DmEdge();bar.Pick=delegate(int i){said+=~X~+i+~ ~;};bar.Bare=delegate{said+=~X-1 ~;};rim.Bar=bar;rim.Desk=Desk;rim.Ask=delegate{said+=~B ~;};IntPtr a=bar.Handle,b=rim.Handle;Application.Run();});t.SetApartmentState(System.Threading.ApartmentState.STA);t.IsBackground=true;t.Start();}
public static void Set(long o,int e){rim.Invoke(new MethodInvoker(delegate{rim.Set(new IntPtr(o),e);}));}
public static void Put(string s){bar.Invoke(new MethodInvoker(delegate{bar.Put(s,1,Screen.PrimaryScreen.Bounds);}));}
public static bool Front(long h){int n=IntPtr.Size==8?40:28;SendInput(1,new byte[n],n);SetForegroundWindow(new IntPtr(h));System.Threading.Thread.Sleep(300);return GetForegroundWindow()==new IntPtr(h);}
public static int Tray(){Rectangle r;GetWindowRect(FindWindowW(~Shell_TrayWnd~,null),out r);return Screen.PrimaryScreen.Bounds.Bottom-r.Y;}
public static void Go(int x,int y){Point p=Cursor.Position;for(int i=1;i<=8;i++){Cursor.Position=new Point(p.X+(x-p.X)*i/8,p.Y+(y-p.Y)*i/8);mouse_event(1,0,0,0,UIntPtr.Zero);System.Threading.Thread.Sleep(15);}for(int i=0;i<4;i++){mouse_event(1,i%2==0?2:-2,3,0,UIntPtr.Zero);System.Threading.Thread.Sleep(30);}}
public static void Click(){mouse_event(2,0,0,0,UIntPtr.Zero);System.Threading.Thread.Sleep(40);mouse_event(4,0,0,0,UIntPtr.Zero);}
}`;
console.log(`param([string]$Out='bar.png')
$ErrorActionPreference='Stop'
$cs=@'
${[...l.slice(0, at), run].join('\n')}
'@ -replace '~',[string][char]34
$r=[ordered]@{};$p=$null
try{
Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ($cs -replace '\\r?\\n',' ');Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$was=[Windows.Forms.Cursor]::Position
function Win($n,$x){"Add-Type -AssemblyName System.Windows.Forms,System.Drawing;\`$x=New-Object Windows.Forms.Form;\`$x.Text='DMTEST $n';\`$x.BackColor='$n';\`$x.StartPosition='Manual';\`$x.Left=$x;\`$x.Top=80;\`$x.Width=500;\`$x.Height=340;[void]\`$x.ShowDialog()"}
$p=@((Win 'Red' 100),(Win 'Blue' 700))|%{Start-Process powershell.exe -NoNewWindow -PassThru -ArgumentList '-NoProfile','-Command',$_}
for($i=0;$i -lt 40;$i++){Start-Sleep -Milliseconds 250;$p|%{$_.Refresh()};if(-not ($p|?{$_.MainWindowHandle -eq 0})){break}}
Start-Sleep -Milliseconds 500;$h=$p|%{$_.MainWindowHandle.ToInt64()}
[DmRun]::Start();Start-Sleep -Milliseconds 700;$s=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$x=[int]($s.Width/2);$y=$s.Bottom-1;$mid=[int]($s.Height*.6)
$b=New-Object Drawing.Bitmap 96,96;$g=[Drawing.Graphics]::FromImage($b);$g.Clear('Gold');$m=New-Object IO.MemoryStream;$b.Save($m,[Drawing.Imaging.ImageFormat]::Png);$icon=[Convert]::ToBase64String($m.ToArray())
$u=[string][char]31;$data=(@((0x101420,0xFFFFFF,0x00FFCC,0x303440 -join $u),('One',0,$icon,'','' -join $u),('',9,'','','' -join $u),('Two',2,$icon,'','' -join $u),('Three',1,$icon,'','' -join $u),('Clock',0,'','18:20','dec. 29.' -join $u)) -join [char]30)
[DmRun]::Go($x,$mid);$r.front=[DmRun]::Front($h[1]);Start-Sleep -Milliseconds 900;$r.trayRest=[DmRun]::Tray()
[DmRun]::Go($x,$y);Start-Sleep -Milliseconds 900;$r.trayWithout=[DmRun]::Tray();[DmRun]::Go($x,$mid);Start-Sleep -Milliseconds 1500
[void][DmRun]::Front($h[1]);[DmRun]::Set($h[0],1);Start-Sleep -Milliseconds 600;$r.strip="$([DmRun]::rim.Bounds) $([DmRun]::rim.Visible)"
[DmRun]::Go($x,$y);Start-Sleep -Milliseconds 700;$r.said=[DmRun]::said.Trim();$r.trayWith=[DmRun]::Tray()
$t=Get-Date;[DmRun]::Put($data);$r.ms=[int]((Get-Date)-$t).TotalMilliseconds;Start-Sleep -Milliseconds 400;$q=[DmRun]::bar.Bounds;$r.bar="$q";$r.sameFront=[DmRun]::GetForegroundWindow().ToInt64() -eq $h[1]
$i=New-Object Drawing.Bitmap $q.Width,$q.Height;[Drawing.Graphics]::FromImage($i).CopyFromScreen($q.Location,[Drawing.Point]::Empty,$q.Size);$i.Save($Out)
[DmRun]::Go($q.Left+36,$q.Top+33);[Windows.Forms.Cursor]::Position=New-Object Drawing.Point ($q.Left+36),($q.Top+33);Start-Sleep -Milliseconds 700;$r.stays=[DmRun]::bar.Visible;[DmRun]::Click();Start-Sleep -Milliseconds 300;$r.click=[DmRun]::said.Trim();$r.gone=-not [DmRun]::bar.Visible
[DmRun]::Go($x,$mid);[DmRun]::Put($data);Start-Sleep -Milliseconds 1200;$r.leaves=-not [DmRun]::bar.Visible
[void][DmRun]::Front($h[0]);Start-Sleep -Milliseconds 600;$r.ownFrontNoStrip=-not [DmRun]::rim.Visible;[DmRun]::Set(0,0)
}catch{$r.fail=[string]$_+' '+$_.ScriptStackTrace}
finally{$p|%{try{Stop-Process -Id $_.Id -Force}catch{}};if($was){[Windows.Forms.Cursor]::Position=$was}}
[Console]::Out.WriteLine(($r|ConvertTo-Json -Compress));[Environment]::Exit(0)`);
