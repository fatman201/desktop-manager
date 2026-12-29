'use strict';
/* Makes a self-contained PowerShell test: is the taskbar over other programs drawn right, and does it slide in and out smoothly?
   node program/test/edge.ps1.js > edge.ps1, then on Windows: powershell -NoProfile -ExecutionPolicy Bypass -File edge.ps1 -Out bar.png
   One blue window of its own at the right edge; it moves the mouse there and back. About 10 seconds. */
const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/running.js'), 'utf8'), l = /const CS=`([\s\S]*?)`;/.exec(src)[1].split('\n');
const cut = (a, b) => l.slice(l.findIndex(x => x.startsWith(a)), l.findIndex(x => x.startsWith(b))), run = `public static class DmRun{
[DllImport(~user32.dll~)]static extern bool SetProcessDPIAware();
[DllImport(~user32.dll~)]public static extern IntPtr GetForegroundWindow();
[DllImport(~user32.dll~)]public static extern void mouse_event(uint f,int x,int y,int d,UIntPtr e);
[DllImport(~user32.dll~)]static extern bool GetWindowRect(IntPtr h,out Rectangle r);
public static DmBar bar;public static Form blue;public static string said=~~;
public static void Start(){System.Threading.Thread t=new System.Threading.Thread(delegate(){SetProcessDPIAware();Rectangle s=Screen.PrimaryScreen.Bounds;blue=new Form();blue.Text=~DMTEST~;blue.FormBorderStyle=FormBorderStyle.None;blue.TopMost=true;blue.BackColor=Color.Blue;blue.StartPosition=FormStartPosition.Manual;blue.Bounds=new Rectangle(s.Right-300,s.Y+100,300,s.Height-200);blue.Show();
bar=new DmBar();bar.Pick=delegate(int i){said+=~X~+i+~ ~;};bar.Bare=delegate{said+=~X-1 ~;};IntPtr a=bar.Handle;Application.Run();});t.SetApartmentState(System.Threading.ApartmentState.STA);t.IsBackground=true;t.Start();}
public static string Put(string s,int e){string r=~ok~;bar.Invoke(new MethodInvoker(delegate{try{bar.Put(s,e,Screen.PrimaryScreen.Bounds);}catch(Exception x){r=x.ToString();}}));return r;}
public static string Watch(int ms){IntPtr h=IntPtr.Zero;bar.Invoke(new MethodInvoker(delegate{h=bar.Handle;}));Rectangle q;StringBuilder o=new StringBuilder();Stopwatch w=Stopwatch.StartNew();int last=-1;while(w.ElapsedMilliseconds<ms){int x=bar.Visible&&GetWindowRect(h,out q)?q.Width-q.X:0;if(x!=last){o.Append(w.ElapsedMilliseconds+~:~+x+~ ~);last=x;}System.Threading.Thread.Sleep(1);}return o.ToString().Trim();}
public static void Click(){mouse_event(2,0,0,0,UIntPtr.Zero);System.Threading.Thread.Sleep(40);mouse_event(4,0,0,0,UIntPtr.Zero);}
}`;
console.log(`param([string]$Out='bar.png')
$ErrorActionPreference='Stop'
$cs=@'
${[l[0], ...cut('public class DmPop:', 'public class DmEdge:'), ...cut('public class DmBar:', 'public class DmBox:'), run].join('\n')}
'@ -replace '~',[string][char]34
$r=[ordered]@{}
try{
Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ($cs -replace '\\r?\\n',' ');Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$was=[Windows.Forms.Cursor]::Position
[DmRun]::Start();Start-Sleep -Milliseconds 900;$s=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$y=[int]($s.Height/2)
function Pic($w,$h,$f){$b=New-Object Drawing.Bitmap $w,$h;$g=[Drawing.Graphics]::FromImage($b);$g.SmoothingMode='AntiAlias';&$f $g;$g.Dispose();$m=New-Object IO.MemoryStream;$b.Save($m,[Drawing.Imaging.ImageFormat]::Png);[Convert]::ToBase64String($m.ToArray())}
$back=Pic 116 400 {param($g);$q=New-Object Drawing.Drawing2D.GraphicsPath;$q.AddArc(26,26,64,64,180,180);$q.AddArc(26,310,64,64,0,180);$q.CloseFigure();$g.FillPath((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(128,200,0,0))),$q)}
$icon=Pic 140 140 {param($g);$g.FillEllipse([Drawing.Brushes]::Gold,28,28,84,84)}
$u=[string][char]31;$X=$s.Width-102;$data=(($s.Width,$X,($y-200),116,400,26,0x40FFFFFF,$back -join $u),('One',26,60,64,54,-1,1130,46,104,140,140,$icon -join $u),('Two',36,140,44,44,22,1130,46,254,140,140,$icon -join $u)) -join [char]30
$bx=$X+58;$by=$y-200+87;[Windows.Forms.Cursor]::Position=New-Object Drawing.Point $bx,($y+60);$fg=[DmRun]::GetForegroundWindow()
$r.put=[DmRun]::Put($data,4);$r.slideIn=[DmRun]::Watch(600);$r.sameFront=[DmRun]::GetForegroundWindow() -eq $fg;$r.bounds=[string][DmRun]::bar.Bounds
function Shot($n){$i=New-Object Drawing.Bitmap 102,400;[Drawing.Graphics]::FromImage($i).CopyFromScreen((New-Object Drawing.Point $X,($y-200)),[Drawing.Point]::Empty,$i.Size);if($n){$i.Save($n)};$i}
$i=Shot $Out;$r.half=[string]$i.GetPixel(58,250);$r.outside=[string]$i.GetPixel(4,200);$r.icon=[string]$i.GetPixel(58,87);$r.iconEdge=[string]$i.GetPixel(35,87)
[Windows.Forms.Cursor]::Position=New-Object Drawing.Point $bx,$by;[DmRun]::mouse_event(1,1,0,0,[UIntPtr]::Zero);Start-Sleep -Milliseconds 700;$i=Shot '';$r.grownEdge=[string]$i.GetPixel(35,87);$r.stays=[DmRun]::bar.Visible
[DmRun]::Click();$r.slideOutClick=[DmRun]::Watch(500);$r.said=[DmRun]::said.Trim()
[Windows.Forms.Cursor]::Position=New-Object Drawing.Point $bx,($y+60);[void][DmRun]::Put($data,4);Start-Sleep -Milliseconds 500
[Windows.Forms.Cursor]::Position=New-Object Drawing.Point ([int]($s.Width/2)),$y;$r.slideOut=[DmRun]::Watch(1100)
}catch{$r.fail=[string]$_+' '+$_.ScriptStackTrace}
finally{if($was){[Windows.Forms.Cursor]::Position=$was}}
[Console]::Out.WriteLine(($r|ConvertTo-Json -Compress));[Environment]::Exit(0)`);
