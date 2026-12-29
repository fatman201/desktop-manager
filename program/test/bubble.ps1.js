'use strict';
/* Makes a self-contained PowerShell test: does an icon of the taskbar over other programs grow without trembling?
   node program/test/bubble.ps1.js > bubble.ps1, then on Windows: powershell -NoProfile -ExecutionPolicy Bypass -File bubble.ps1
   It draws one icon in 27 sizes, the old way and the way in use, and says how far its middle and its edges wander. About 5 seconds. */
const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/running.js'), 'utf8'), l = /const CS=`([\s\S]*?)`;/.exec(src)[1].split('\n');
const cut = (a, b) => l.slice(l.findIndex(x => x.startsWith(a)), l.findIndex(x => x.startsWith(b))), run = `public static class DmRun{
static string M(Func<float,Bitmap> d){double pc=0,pe=0,wc=0,we=0,lo=1e9,hi=-1e9;for(int n=0;n<=26;n++){float v=1+n*0.005f;using(Bitmap b=d(v)){double s=0,x=0,e=0;for(int j=0;j<140;j++)for(int i=0;i<116;i++){double a=b.GetPixel(i,j).A;s+=a;x+=a*i;if(j==70&&i<58)e+=a/255;}x/=s;e-=21*v;if(n>0){wc=Math.Max(wc,Math.Abs(x-pc));we=Math.Max(we,Math.Abs(e-pe));}pc=x;pe=e;lo=Math.Min(lo,x);hi=Math.Max(hi,x);}}
return ~middle jumps ~+wc.ToString(~0.000~)+~ px, wanders ~+(hi-lo).ToString(~0.000~)+~ px, edge jumps ~+we.ToString(~0.000~)+~ px~;}
static Image Icon(int z){Bitmap b=new Bitmap(70*z,70*z);using(Graphics g=Graphics.FromImage(b)){g.SmoothingMode=SmoothingMode.AntiAlias;g.FillEllipse(Brushes.Gold,14*z,14*z,42*z,42*z);}return b;}
public static string Old(){Image p=Icon(1);return M(delegate(float v){Bitmap b=new Bitmap(116,140,System.Drawing.Imaging.PixelFormat.Format32bppPArgb);using(Graphics g=Graphics.FromImage(b)){g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.PixelOffsetMode=PixelOffsetMode.HighQuality;g.DrawImage(p,new RectangleF(23-35*(v-1),35-35*(v-1),70*v,70*v));}return b;});}
public static string Fresh(){DmBar b=new DmBar();System.Reflection.BindingFlags f=System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Instance;MemoryStream m=new MemoryStream(),e=new MemoryStream();Icon(2).Save(m,System.Drawing.Imaging.ImageFormat.Png);new Bitmap(116,140).Save(e,System.Drawing.Imaging.ImageFormat.Png);Rectangle s=Screen.PrimaryScreen.Bounds;string u=((char)31).ToString();
b.Put(string.Join(u,new string[]{s.Width.ToString(),(s.Width-102).ToString(),~100~,~116~,~140~,~26~,~0~,Convert.ToBase64String(e.ToArray())})+(char)30+string.Join(u,new string[]{~One~,~26~,~40~,~64~,~54~,~-1~,~1130~,~46~,~70~,~140~,~140~,Convert.ToBase64String(m.ToArray())}),4,s);b.Off();
object i=((System.Collections.IList)typeof(DmBar).GetField(~L~,f).GetValue(b))[0];System.Reflection.MethodInfo d=typeof(DmBar).GetMethod(~Build~,f);Stopwatch w=Stopwatch.StartNew();string r=M(delegate(float v){i.GetType().GetField(~g~).SetValue(i,v);d.Invoke(b,null);return new Bitmap((Image)typeof(DmBar).GetField(~all~,f).GetValue(b));});
w.Restart();for(int n=0;n<50;n++)d.Invoke(b,null);return r+~, one picture ~+(w.Elapsed.TotalMilliseconds/50).ToString(~0.0~)+~ ms~;}
}`;
console.log(`$ErrorActionPreference='Stop'
$cs=@'
${[l[0], ...cut('public class DmPop:', 'public class DmEdge:'), ...cut('public class DmBar:', 'public class DmBox:'), run].join('\n')}
'@ -replace '~',[string][char]34
$r=[ordered]@{}
try{
Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ($cs -replace '\\r?\\n',' ')
$r.old=[DmRun]::Old();$r.new=[DmRun]::Fresh()
}catch{$r.fail=[string]$_+' '+$_.ScriptStackTrace}
[Console]::Out.WriteLine(($r|ConvertTo-Json -Compress));[Environment]::Exit(0)`);
