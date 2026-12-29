'use strict';
/* Makes a self-contained PowerShell test: do the invisible strips lie at the right edges of the screen, and does only the one of our taskbar ask for it?
   node program/test/strip.ps1.js > strip.ps1, then on Windows: powershell -NoProfile -ExecutionPolicy Bypass -File strip.ps1
   One small window of its own; it moves the mouse to the bottom edge and back. About 6 seconds. */
const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/running.js'), 'utf8'), l = /const CS=`([\s\S]*?)`;/.exec(src)[1].split('\n');
const cut = (a, b) => l.slice(l.findIndex(x => x.startsWith(a)), l.findIndex(x => x.startsWith(b))), run = `public class DmBar{public bool Visible,Hot;public void Off(){}public void Away(){}}
public static class DmRun{
[DllImport(~user32.dll~)]static extern bool SetProcessDPIAware();
[DllImport(~user32.dll~)]static extern bool SetForegroundWindow(IntPtr h);
[DllImport(~user32.dll~)]static extern IntPtr GetForegroundWindow();
[DllImport(~user32.dll~)]static extern uint SendInput(uint n,byte[] i,int s);
[DllImport(~user32.dll~)]static extern void mouse_event(uint f,int x,int y,int d,UIntPtr e);
static Form win;static DmPop own;static DmEdge rim,wall;public static string said=~~;static IntPtr w,o;
public static void Start(){System.Threading.Thread t=new System.Threading.Thread(delegate(){SetProcessDPIAware();win=new Form();win.Text=~DMTEST~;win.StartPosition=FormStartPosition.Manual;win.Bounds=new Rectangle(500,300,500,340);win.Show();w=win.Handle;own=new DmPop();o=own.Handle;
DmBar b=new DmBar();rim=new DmEdge();wall=new DmEdge();rim.Bar=wall.Bar=b;rim.Desk=wall.Desk=delegate(IntPtr h){return false;};wall.Main=rim;rim.Ask=delegate{said+=~B~+rim.Side+~ ~;};wall.Ask=delegate{said+=~wall ~;};IntPtr x=rim.Handle,y=wall.Handle;Application.Run();});t.SetApartmentState(System.Threading.ApartmentState.STA);t.IsBackground=true;t.Start();}
public static bool Front(){int n=IntPtr.Size==8?40:28;SendInput(1,new byte[n],n);SetForegroundWindow(w);System.Threading.Thread.Sleep(300);return GetForegroundWindow()==w;}
public static string Set(int e){win.Invoke(new MethodInvoker(delegate{rim.Set(o,e);wall.Set(o,e);}));System.Threading.Thread.Sleep(900);string r=~~;win.Invoke(new MethodInvoker(delegate{r=~rim ~+rim.Visible+~ ~+rim.Bounds+~ wall ~+wall.Visible+~ ~+wall.Bounds;}));return r;}
public static void Go(int x,int y){Point p=Cursor.Position;for(int i=1;i<=8;i++){Cursor.Position=new Point(p.X+(x-p.X)*i/8,p.Y+(y-p.Y)*i/8);mouse_event(1,0,0,0,UIntPtr.Zero);System.Threading.Thread.Sleep(15);}for(int i=0;i<4;i++){mouse_event(1,i%2==0?2:-2,3,0,UIntPtr.Zero);System.Threading.Thread.Sleep(30);}}
}`;
console.log(`$ErrorActionPreference='Stop'
$cs=@'
${[l[0], ...cut('public class DmPop:', 'public class DmBar:'), run].join('\n')}
'@ -replace '~',[string][char]34
$r=[ordered]@{}
try{
Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ($cs -replace '\\r?\\n',' ');Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$was=[Windows.Forms.Cursor]::Position;[DmRun]::Start();Start-Sleep -Milliseconds 900;$s=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$r.screen=[string]$s
[DmRun]::Go(750,470);$r.front=[DmRun]::Front();$r.bottom=[DmRun]::Set(1);[DmRun]::Go(750,$s.Bottom-1);Start-Sleep -Milliseconds 400;$r.said=[DmRun]::said.Trim();[DmRun]::Go(750,470)
$r.left=[DmRun]::Set(3);$r.right=[DmRun]::Set(4);$r.off=[DmRun]::Set(0)
}catch{$r.fail=[string]$_+' '+$_.ScriptStackTrace}
finally{if($was){[Windows.Forms.Cursor]::Position=$was}}
[Console]::Out.WriteLine(($r|ConvertTo-Json -Compress));[Environment]::Exit(0)`);
