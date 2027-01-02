'use strict';
/* =====================================================================
   RUNNING: the open windows of Windows programs, on this page's taskbar.

   Works only in the Windows app, after starting programs was allowed.
   One small PowerShell process runs next to the page. Once a second it
   asks Windows for the open windows (the same ones Alt+Tab shows) and
   writes the list when it changed. It also asks Windows for one shortcut
   (Ctrl+Í, or what Settings says) that works in every program and opens
   the window switcher; it sees no other key. Apart from that it only reads,
   and does three things when asked: bring a window forward, minimize it, or ask it to close,
   the way its own X button does. It ends when this app closes.
   Windows lets only the process with the last input change the window in
   front. A request it refuses makes the program's button flash and holds
   the Windows taskbar on screen. So an empty mouse event (no movement, no
   button) goes first, a minimized window is restored only once it is in
   front, and at the end any flashing is ended.
   ===================================================================== */
const Running=(()=>{
 /* ~ stands for a double quote, so nothing has to be escaped on the command line */
 const CS=`using System;using System.IO;using System.Drawing;using System.Drawing.Drawing2D;using System.Windows.Forms;using System.Text;using System.Diagnostics;using System.Collections.Generic;using System.Runtime.InteropServices;
public class DmPop:Form{
[DllImport(~user32.dll~)]protected static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);
protected float k=1;
public DmPop(){FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;AutoScaleMode=AutoScaleMode.None;DoubleBuffered=true;}
protected override bool ShowWithoutActivation{get{return true;}}
protected override CreateParams CreateParams{get{CreateParams q=base.CreateParams;q.ExStyle|=0x08000088;return q;}}
protected int Z(float v){return (int)Math.Round(v*k);}
protected void Up(){if(!Visible)Show();SetWindowPos(Handle,new IntPtr(-1),0,0,0,0,0x53);}
protected static Image Pic(string s){if(s.Length==0)return null;using(MemoryStream m=new MemoryStream(Convert.FromBase64String(s)))using(Image b=Image.FromStream(m))return new Bitmap(b);}
protected static Color Rgb(string s){return Color.FromArgb(255,Color.FromArgb(int.Parse(s)));}
protected static GraphicsPath Round(Rectangle r,int d){GraphicsPath g=new GraphicsPath();g.AddArc(r.X,r.Y,d,d,180,90);g.AddArc(r.Right-d,r.Y,d,d,270,90);g.AddArc(r.Right-d,r.Bottom-d,d,d,0,90);g.AddArc(r.X,r.Bottom-d,d,d,90,90);g.CloseFigure();return g;}
protected void Shape(int d){using(GraphicsPath g=Round(new Rectangle(0,0,Width+1,Height+1),d)){Region old=Region;Region=new Region(g);if(old!=null)old.Dispose();}}
}
public class DmEdge:DmPop{
[DllImport(~user32.dll~)]static extern IntPtr GetForegroundWindow();
[DllImport(~user32.dll~)]static extern bool IsWindow(IntPtr h);
[DllImport(~user32.dll~)]static extern bool IsZoomed(IntPtr h);
[DllImport(~user32.dll~)]static extern bool GetWindowRect(IntPtr h,out Rectangle r);
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)]static extern IntPtr FindWindowW(string c,string n);
[DllImport(~user32.dll~)]static extern IntPtr WindowFromPoint(Point p);
[DllImport(~user32.dll~)]static extern IntPtr GetAncestor(IntPtr h,uint f);
public bool Seen(){Rectangle r;if(!GetWindowRect(own,out r))return false;int n=0,d;using(Graphics g=CreateGraphics())d=(int)(44*g.DpiX/96);int w=r.Width-r.X,t=r.Height-r.Y;for(int i=0;i<9;i++){float q=0.3f+i*0.05f;Point p=edge==1?new Point(r.X+(int)(w*q),r.Height-d):edge==2?new Point(r.X+(int)(w*q),r.Y+d):edge==3?new Point(r.X+d,r.Y+(int)(t*q)):new Point(r.Width-d,r.Y+(int)(t*q));if(GetAncestor(WindowFromPoint(p),2)==own)n++;}return n>4;}
public void Again(){if(near==0&&edge!=0)Look();}
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)]static extern IntPtr FindWindowExW(IntPtr p,IntPtr a,string c,string n);
[DllImport(~user32.dll~)]static extern bool IsIconic(IntPtr h);
public int N;Rectangle last;
public Rectangle Spot{get{if(N==0)return Screen.PrimaryScreen.Bounds;if(IsWindow(own)&&!IsIconic(own))last=Screen.FromHandle(own).Bounds;return last;}}
int Tray(Rectangle s){Rectangle r;IntPtr h=IntPtr.Zero;if(N==0)h=FindWindowW(~Shell_TrayWnd~,null);else for(int i=0;i<9;i++){h=FindWindowExW(IntPtr.Zero,h,~Shell_SecondaryTrayWnd~,null);if(h==IntPtr.Zero||Screen.FromHandle(h).Bounds==s)break;}if(h==IntPtr.Zero||!GetWindowRect(h,out r))return N==0?1:-1;int w=r.Width-r.X,t=r.Height-r.Y;return w>=t?(r.Y+r.Height>s.Y+s.Bottom?1:2):(r.X+r.Width>s.X+s.Right?4:3);}
public Func<IntPtr,bool> Desk;public Action Ask;public DmBar Bar;public DmEdge Main;int edge;IntPtr own;Timer t=new Timer();int near;bool done;
public DmEdge(){Opacity=0.01;BackColor=Color.Black;t.Tick+=delegate{Look();};MouseMove+=delegate{if(Main==null&&near==0&&!Bar.Visible&&MouseButtons==MouseButtons.None){near=1;t.Interval=25;t.Stop();t.Start();}};}
public void Set(IntPtr o,int e){own=o;edge=e;near=0;if(e==0){t.Stop();Hide();Bar.Off();}else{t.Interval=400;t.Start();Look();}}
static bool Full(IntPtr f,Rectangle s){Rectangle r;return !IsZoomed(f)&&GetWindowRect(f,out r)&&r.X<=s.X&&r.Y<=s.Y&&r.Width>=s.Right&&r.Height>=s.Bottom;}
void Look(){try{if(near==1){near=2;t.Interval=400;if(Visible&&!Bar.Visible&&Bounds.Contains(Cursor.Position)&&MouseButtons==MouseButtons.None)Ask();return;}near=0;
IntPtr f=GetForegroundWindow();if(f==IntPtr.Zero&&edge!=0)return;Rectangle s=Spot;if(Main!=null&&edge!=0)edge=Tray(s);bool on=edge>0&&(Main==null||edge!=Main.edge)&&IsWindow(own)&&f!=IntPtr.Zero&&!Desk(f)&&(f==own?N>0:!Full(f,s));if(!on){if(Visible)Hide();if(Bar.Visible&&!Bar.Hot)Bar.Away();return;}
Rectangle r=edge==1?new Rectangle(s.X,s.Bottom-3,s.Width,3):edge==2?new Rectangle(s.X,s.Y,s.Width,3):edge==3?new Rectangle(s.X,s.Y,3,s.Height):new Rectangle(s.Right-3,s.Y,3,s.Height);if(Bounds!=r)Bounds=r;Up();if(Main==null){if(!Bounds.Contains(Cursor.Position))done=false;else if(Bar.Visible)done=true;else if(MouseButtons==MouseButtons.None&&(!done||Seen()))Ask();}}catch(Exception){}}
public int Side{get{return edge;}}
}
public class DmBar:DmPop{
[DllImport(~user32.dll~)]static extern bool UpdateLayeredWindow(IntPtr h,IntPtr d,ref Point p,ref Size z,IntPtr s,ref Point o,int c,ref int b,int f);
[DllImport(~gdi32.dll~)]static extern IntPtr CreateCompatibleDC(IntPtr d);
[DllImport(~gdi32.dll~)]static extern IntPtr SelectObject(IntPtr d,IntPtr o);
[DllImport(~gdi32.dll~)]static extern bool DeleteObject(IntPtr o);
[DllImport(~gdi32.dll~)]static extern bool DeleteDC(IntPtr d);
[DllImport(~dwmapi.dll~)]static extern int DwmFlush();
class It{public int[] p;public int pw,ph;public Rectangle r;public RectangleF i;public int t;public float z,g=1,a=1,b=1;public long w=-999;}
List<It> L=new List<It>();Image back;Bitmap all;Color tile;int over=-1,down=-1,edge,pad;Point src;Rectangle goal,scr;float pos,from,to;long t0,seen;bool gone,dirty;Stopwatch w=Stopwatch.StartNew();Timer t=new Timer();public Action<int> Pick,Hint;public Action Bare;public DmBox Pk;long ot;bool told;
public DmBar(){t.Tick+=delegate{try{Tick();}catch(Exception){Off();}};}
protected override CreateParams CreateParams{get{CreateParams q=base.CreateParams;q.ExStyle|=0x80000;return q;}}
public bool Hot{get{return Visible&&!gone&&(goal.Contains(Cursor.Position)||Pk.Visible);}}
public void Off(){t.Stop();over=down=-1;pos=to=0;Hide();}
public void Away(){if(Visible)Glide(0);}
void Glide(float v){if(to==v)return;from=pos;to=v;t0=w.ElapsedMilliseconds;t.Interval=10;t.Start();}
Rectangle Q(string[] q,int i){return new Rectangle(Z(int.Parse(q[i])),Z(int.Parse(q[i+1])),Z(int.Parse(q[i+2])),Z(int.Parse(q[i+3])));}
public void Put(string s,int e,Rectangle a){string[] f=s.Split((char)30);string[] o=f[0].Split((char)31);if(o.Length>8&&(!Visible||gone||to==0))return;L.Clear();if(back!=null)back.Dispose();edge=e;scr=a;
k=(float)a.Width/int.Parse(o[0]);if(Math.Abs(k-1)<0.01f)k=1;goal=Q(o,1);goal.Offset(a.Location);pad=Z(int.Parse(o[5]));tile=Color.FromArgb(int.Parse(o[6]));back=Pic(o[7]);
for(int i=1;i<f.Length;i++){string[] q=f[i].Split((char)31);It n=new It();n.r=Q(q,1);n.t=Z(int.Parse(q[5]));n.z=int.Parse(q[6])/1000f;if(q[11].Length>0){n.i=new RectangleF(int.Parse(q[7])*k/2,int.Parse(q[8])*k/2,int.Parse(q[9])*k/2,int.Parse(q[10])*k/2);using(Image m=Pic(q[11]))using(Bitmap b=new Bitmap(m.Width,m.Height,PF)){using(Graphics g=Graphics.FromImage(b))g.DrawImage(m,new Rectangle(0,0,m.Width,m.Height));n.pw=m.Width;n.ph=m.Height;n.p=Raw(b,null);}}L.Add(n);}
over=down=-1;gone=false;seen=w.ElapsedMilliseconds;if(!Visible)pos=to=0;dirty=true;Build();Send();Up();Send();Glide(1);}
void Build(){dirty=false;if(all==null||all.Size!=goal.Size){if(all!=null)all.Dispose();all=new Bitmap(goal.Width,goal.Height,PF);}
using(Graphics g=Graphics.FromImage(all)){g.Clear(Color.Transparent);g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.PixelOffsetMode=PixelOffsetMode.HighQuality;g.SmoothingMode=SmoothingMode.AntiAlias;g.DrawImage(back,0,0,goal.Width,goal.Height);
for(int j=0;j<L.Count;j++){It e=L[j];float v=e.g,h=e.z>1?Math.Max(0,Math.Min(1,(v-1)/(e.z-1))):j==over?1:0;if(e.t>=0&&h>0)using(SolidBrush d=new SolidBrush(Color.FromArgb((int)(tile.A*h),tile)))using(GraphicsPath o=Soft(BigF(e.r,v),Math.Max(2,e.t*2*v)))g.FillPath(d,o);}}
int[] u=Raw(all,null);foreach(It e in L)if(e.p!=null)Lay(u,e);Raw(all,u);}
const System.Drawing.Imaging.PixelFormat PF=System.Drawing.Imaging.PixelFormat.Format32bppPArgb;
static int[] Raw(Bitmap b,int[] u){bool w=u!=null;if(!w)u=new int[b.Width*b.Height];System.Drawing.Imaging.BitmapData d=b.LockBits(new Rectangle(0,0,b.Width,b.Height),w?System.Drawing.Imaging.ImageLockMode.WriteOnly:System.Drawing.Imaging.ImageLockMode.ReadOnly,PF);try{if(w)Marshal.Copy(u,0,d.Scan0,u.Length);else Marshal.Copy(d.Scan0,u,0,u.Length);}finally{b.UnlockBits(d);}return u;}
void Lay(int[] u,It e){RectangleF r=BigF(e.i,e.g);int W=all.Width,H=all.Height,w=e.pw,h=e.ph,x1=Math.Min(W,(int)Math.Ceiling(r.Right)),y1=Math.Min(H,(int)Math.Ceiling(r.Bottom)),x0=Math.Max(0,(int)r.X);
for(int y=Math.Max(0,(int)r.Y);y<y1;y++){float b=(y+0.5f-r.Y)*h/r.Height-0.5f;int m=(int)Math.Floor(b);b-=m;for(int x=x0;x<x1;x++){float a=(x+0.5f-r.X)*w/r.Width-0.5f;int l=(int)Math.Floor(a);a-=l;float A=0,R=0,G=0,B=0;
for(int c=0;c<4;c++){int X=l+(c&1),Y=m+(c>>1);if(X<0||Y<0||X>=w||Y>=h)continue;int p=e.p[Y*w+X];if(p==0)continue;float f=((c&1)==0?1-a:a)*(c<2?1-b:b);A+=f*(p>>24&255);R+=f*(p>>16&255);G+=f*(p>>8&255);B+=f*(p&255);}
if(A<0.5f)continue;int o=u[y*W+x];float q=1-A/255;u[y*W+x]=(int)(A+q*(o>>24&255)+0.5f)<<24|(int)(R+q*(o>>16&255)+0.5f)<<16|(int)(G+q*(o>>8&255)+0.5f)<<8|(int)(B+q*(o&255)+0.5f);}}}
static GraphicsPath Soft(RectangleF r,float d){GraphicsPath g=new GraphicsPath();g.AddArc(r.X,r.Y,d,d,180,90);g.AddArc(r.Right-d,r.Y,d,d,270,90);g.AddArc(r.Right-d,r.Bottom-d,d,d,0,90);g.AddArc(r.X,r.Bottom-d,d,d,90,90);g.CloseFigure();return g;}
static RectangleF BigF(RectangleF r,float v){return new RectangleF(r.X-r.Width*(v-1)/2,r.Y-r.Height*(v-1)/2,r.Width*v,r.Height*v);}
void Send(){int full=edge==1?scr.Bottom-goal.Y:edge==2?goal.Bottom-scr.Y:edge==3?goal.Right-scr.X:scr.Right-goal.X,d=(int)Math.Round((1-pos)*full);Rectangle r=goal;if(edge==1)r.Y+=d;else if(edge==2)r.Y-=d;else if(edge==3)r.X-=d;else r.X+=d;
Rectangle v=Rectangle.Intersect(r,scr);if(v.Width<1||v.Height<1)v=new Rectangle(edge==4?scr.Right-1:scr.X,edge==1?scr.Bottom-1:scr.Y,1,1);src=new Point(v.X-r.X,v.Y-r.Y);if(src.X<0||src.Y<0||src.X>=goal.Width||src.Y>=goal.Height)src=Point.Empty;
IntPtr c=CreateCompatibleDC(IntPtr.Zero),b=all.GetHbitmap(Color.FromArgb(0)),was=SelectObject(c,b);try{Point p=v.Location;Size z=v.Size;int m=0x01FF0000;UpdateLayeredWindow(Handle,IntPtr.Zero,ref p,ref z,c,ref src,0,ref m,2);}finally{SelectObject(c,was);DeleteObject(b);DeleteDC(c);}}
bool Side(Point p){return edge==1?p.Y>scr.Bottom-4:edge==2?p.Y<scr.Y+4:edge==3?p.X<scr.X+4:p.X>scr.Right-4;}
static float Back(float q){q-=1;return 1+2.9f*q*q*q+1.9f*q*q;}
void Tick(){long n=w.ElapsedMilliseconds;bool go=pos!=to,wake=go;if(go){float q=Math.Min(1,(n-t0)/(to==1?320f:300f)),x=1-q;pos=from+(to-from)*(to==1?1-x*x*x*x:q*q*(3-2*q));if(q==1)pos=to;}
if(pos==0&&to==0){Off();return;}
for(int i=0;i<L.Count;i++){It e=L[i];float a=gone||i!=over?1:i==down?0.95f:e.z;if(a!=e.b){e.a=e.g;e.b=a;e.w=n;}if(e.g!=e.b){float q=Math.Min(1,(n-e.w)/380f);e.g=q==1?e.b:e.a+(e.b-e.a)*Back(q);dirty=wake=true;}}
if(dirty){Build();go=true;}if(go)Send();if(!gone){if(Hot||Side(Cursor.Position)){seen=n;Glide(1);}else if(n-seen>380)Glide(0);}
if(!told&&!gone&&over>=0&&pos==to&&n-ot>(Pk.Visible?120:380)){told=true;Hint(over);}t.Interval=wake||pos!=to?10:50;if(wake)try{DwmFlush();}catch(Exception){}}
int Find(Point p){p.Offset(src);if(!gone)for(int i=0;i<L.Count;i++)if(L[i].r.Contains(p))return i;return -1;}
void Over(int i){if(i==over)return;over=i;ot=w.ElapsedMilliseconds;told=false;down=-1;dirty=true;t.Interval=10;}
protected override void OnMouseMove(MouseEventArgs v){Over(Find(v.Location));if(Pk.Visible)ot=w.ElapsedMilliseconds;}
protected override void OnMouseLeave(EventArgs v){Over(-1);}
protected override void OnMouseDown(MouseEventArgs v){if(v.Button==MouseButtons.Left){told=true;Pk.Off();down=Find(v.Location);t.Interval=10;}}
protected override void OnMouseUp(MouseEventArgs v){int i=Find(v.Location);down=-1;if(v.Button!=MouseButtons.Left||gone)return;Point p=v.Location;p.Offset(src);if(i<0&&!Rectangle.Inflate(new Rectangle(Point.Empty,goal.Size),-pad,-pad).Contains(p))return;gone=true;Glide(0);if(i<0)Bare();else Pick(i);}
}
public class DmBox:DmPop{
[DllImport(~dwmapi.dll~)]static extern int DwmRegisterThumbnail(IntPtr d,IntPtr s,out IntPtr t);
[DllImport(~dwmapi.dll~)]static extern int DwmUnregisterThumbnail(IntPtr t);
[DllImport(~dwmapi.dll~)]static extern int DwmQueryThumbnailSourceSize(IntPtr t,out Size s);
[DllImport(~dwmapi.dll~)]static extern int DwmUpdateThumbnailProperties(IntPtr t,byte[] p);
class It{public IntPtr h,t;public Image p,q,s;public Rectangle r;public bool pic;}Image back;int turn;
List<It> L=new List<It>();int at,top,cols=1,rows=1,cw,ch,cp,ct,cu;Color[] c=new Color[4];public Action<int> Pick,Kill;
[DllImport(~user32.dll~)]static extern bool ClientToScreen(IntPtr h,ref Point p);
bool pk,hx;public Point Base;Rectangle near;int left;Timer t=new Timer();public Action Gone;
public DmBox(){t.Interval=50;t.Tick+=delegate{if(In())left=0;else if(++left>6)Off();};}
bool In(){Point p=Cursor.Position;return near.Contains(p)||Bounds.Contains(p);}
[DllImport(~user32.dll~)]static extern IntPtr MonitorFromPoint(Point p,uint f);
[DllImport(~shcore.dll~)]static extern int GetDpiForMonitor(IntPtr m,int t,out uint x,out uint y);
float Dpi(Rectangle a){uint x,y;try{if(GetDpiForMonitor(MonitorFromPoint(new Point(a.X+a.Width/2,a.Y+a.Height/2),2),0,out x,out y)==0&&x>0)return x/96f;}catch(Exception){}using(Graphics g=CreateGraphics())return g.DpiX/96f;}
static Rectangle Q(string[] o,int i,Point z){return new Rectangle(int.Parse(o[i])+z.X,int.Parse(o[i+1])+z.Y,int.Parse(o[i+2]),int.Parse(o[i+3]));}
Rectangle Cross(It e){return new Rectangle(e.r.Right-Z(34),e.r.Y+Z(8),Z(24),Z(24));}
protected override void OnMouseMove(MouseEventArgs v){if(!pk)return;int n=-1;bool x=false;for(int i=0;i<L.Count;i++)if(L[i].r.Contains(v.Location)){n=i;x=Cross(L[i]).Contains(v.Location);}if(n!=at||x!=hx){at=n;hx=x;Invalidate();}}
protected override void OnMouseLeave(EventArgs v){if(pk){at=-1;hx=false;Invalidate();}}
protected override void OnMouseUp(MouseEventArgs v){if(!pk||v.Button!=MouseButtons.Left||at<0)return;if(hx)Kill(at);else Pick(at);}
void Drop(){foreach(It i in L)if(i.t!=IntPtr.Zero){DwmUnregisterThumbnail(i.t);i.t=IntPtr.Zero;}}
void Clean(){Drop();foreach(It i in L)foreach(Image m in new Image[]{i.p,i.q,i.s})if(m!=null)m.Dispose();L.Clear();if(back!=null)back.Dispose();back=null;}
public void Off(){t.Stop();Drop();if(pk&&Visible)Gone();Hide();}
public void Put(string s,Rectangle a){Clean();string[] f=s.Split((char)30);string[] o=f[0].Split((char)31);at=int.Parse(o[0]);for(int i=0;i<4;i++)c[i]=i==3?Color.FromArgb(int.Parse(o[4])):Rgb(o[i+1]);turn=int.Parse(o[5]);back=Pic(o[6]);pk=o.Length>7;cw=pk?212:196;ch=pk?160:172;cp=pk?38:10;ct=pk?112:114;cu=pk?10:16;
for(int i=1;i<f.Length;i++){string[] q=f[i].Split((char)31);It e=new It();e.h=new IntPtr(long.Parse(q[0]));e.p=Pic(q[1]);e.q=Pic(q[2]);e.s=Pic(q[3]);L.Add(e);}
if(pk){k=int.Parse(o[7])/1000f;cols=int.Parse(o[8]);rows=99;top=left=0;hx=false;Point j=Base;IntPtr m=new IntPtr(long.Parse(o[9]));if(m!=IntPtr.Zero){j=Point.Empty;ClientToScreen(m,ref j);}near=Q(o,10,j);Bounds=Q(o,14,j);if(!In()){Off();if(!Visible)Gone();return;}Shape(Z(turn));Place();Up();Refresh();t.Start();return;}
k=Dpi(a);int n=L.Count,w=Z(196),h=Z(172),y=Z(10),u=Z(16);
cols=Math.Max(1,Math.Min(Math.Min(n,6),(a.Width*92/100-2*u+y)/(w+y)));rows=Math.Max(1,Math.Min((n+cols-1)/cols,(a.Height*88/100-2*u+y)/(h+y)));top=0;
Size z=new Size(cols*(w+y)-y+2*u,rows*(h+y)-y+2*u);Bounds=new Rectangle(a.X+(a.Width-z.Width)/2,a.Y+(a.Height-z.Height)/2,z.Width,z.Height);
Shape(Z(turn));Place();Up();Refresh();}
public void Go(int i){if(i<0||i>=L.Count)return;at=i;int r=at/cols;if(r<top||r>=top+rows)Place();Invalidate();}
void Place(){Drop();int r=at/cols;if(r<top)top=r;if(r>=top+rows)top=r-rows+1;int w=Z(cw),h=Z(ch),y=Z(10),u=Z(cu);
for(int i=0;i<L.Count;i++){It e=L[i];int q=i/cols;if(q<top||q>=top+rows){e.r=Rectangle.Empty;continue;}int m=Math.Min(cols,L.Count-q*cols),x=(Width-m*(w+y)+y)/2+(i-q*cols)*(w+y);e.r=new Rectangle(x,u+(q-top)*(h+y),w,h);Live(e);}}
void Live(It e){e.pic=false;if(e.h==IntPtr.Zero)return;Size s;try{if(DwmRegisterThumbnail(Handle,e.h,out e.t)!=0){e.t=IntPtr.Zero;return;}if(DwmQueryThumbnailSourceSize(e.t,out s)!=0||s.Width<1||s.Height<60){Drop1(e);return;}}catch(Exception){e.t=IntPtr.Zero;return;}
Rectangle b=Inner(e.r);float v=Math.Min((float)b.Width/s.Width,(float)b.Height/s.Height);int w=Math.Max(1,(int)(s.Width*v)),h=Math.Max(1,(int)(s.Height*v)),x=b.X+(b.Width-w)/2,y=b.Y+(b.Height-h)/2;
byte[] p=new byte[48];int[] d=new int[]{9,x,y,x+w,y+h};Buffer.BlockCopy(d,0,p,0,20);for(int i=36;i<44;i++)p[i]=1;e.pic=DwmUpdateThumbnailProperties(e.t,p)==0;}
void Drop1(It e){DwmUnregisterThumbnail(e.t);e.t=IntPtr.Zero;}
Rectangle Inner(Rectangle r){return new Rectangle(r.X+Z(10),r.Y+Z(cp),r.Width-Z(20),Z(ct));}
protected override void OnPaint(PaintEventArgs v){Graphics g=v.Graphics;g.Clear(c[0]);g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.PixelOffsetMode=PixelOffsetMode.HighQuality;if(back!=null)g.DrawImage(back,new Rectangle(-Z(2),-Z(2),Width+Z(4),Height+Z(4)));g.PixelOffsetMode=PixelOffsetMode.Default;g.SmoothingMode=SmoothingMode.AntiAlias;
using(Pen q=new Pen(c[3],Z(2)))using(GraphicsPath o=Round(new Rectangle(0,0,Width-1,Height-1),Z(turn)))g.DrawPath(q,o);
using(SolidBrush t=new SolidBrush(c[3]))
for(int i=0;i<L.Count;i++){It e=L[i];if(e.r.IsEmpty)continue;if(i==at){using(GraphicsPath o=Round(e.r,Z(36))){g.FillPath(t,o);using(Pen q=new Pen(c[2],Z(2)))g.DrawPath(q,o);}}
Rectangle b=Inner(e.r);if(!e.pic){using(GraphicsPath o=Round(b,Z(24)))g.FillPath(t,o);if(e.p!=null)g.DrawImage(e.p,e.p.Width!=e.p.Height?b:new Rectangle(b.X+(b.Width-Z(84))/2,b.Y+(b.Height-Z(84))/2,Z(84),Z(84)));}
Image m=i==at&&!pk?e.s:e.q;if(m!=null)g.DrawImage(m,new Rectangle(b.X,pk?e.r.Y+Z(8):b.Bottom+Z(9),b.Width,b.Width*m.Height/m.Width));
if(pk){Rectangle x=Cross(e);bool z=i==at&&hx;if(z)using(SolidBrush d=new SolidBrush(Color.FromArgb(217,65,65)))using(GraphicsPath o=Round(x,Z(15)))g.FillPath(d,o);x.Inflate(-Z(8),-Z(8));using(Pen q=new Pen(z?Color.White:c[1],Z(1.6f))){g.DrawLine(q,x.X,x.Y,x.Right,x.Bottom);g.DrawLine(q,x.Right,x.Y,x.X,x.Bottom);}}}}
protected override void OnMouseDown(MouseEventArgs v){if(!pk)for(int i=0;i<L.Count;i++)if(L[i].r.Contains(v.Location)&&Pick!=null){Pick(i);return;}}
}
public static class DmWin{
delegate bool P(IntPtr h,IntPtr l);
[DllImport(~user32.dll~)]static extern bool EnumWindows(P p,IntPtr l);
[DllImport(~user32.dll~)]static extern bool IsWindow(IntPtr h);
[DllImport(~user32.dll~)]static extern bool IsWindowVisible(IntPtr h);
[DllImport(~user32.dll~)]static extern bool IsIconic(IntPtr h);
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)]static extern int GetWindowTextW(IntPtr h,StringBuilder s,int n);
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)]static extern int GetClassNameW(IntPtr h,StringBuilder s,int n);
[DllImport(~user32.dll~,EntryPoint=~GetWindowLongW~)]static extern int GetWindowLong(IntPtr h,int i);
[DllImport(~user32.dll~)]static extern IntPtr GetWindow(IntPtr h,uint c);
[DllImport(~user32.dll~)]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
[DllImport(~user32.dll~)]static extern IntPtr GetForegroundWindow();
[DllImport(~user32.dll~)]static extern bool SetForegroundWindow(IntPtr h);
[DllImport(~user32.dll~)]static extern bool ShowWindowAsync(IntPtr h,int c);
[DllImport(~user32.dll~)]static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);
[DllImport(~user32.dll~,EntryPoint=~PostMessageW~)]static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
[DllImport(~user32.dll~)]static extern void keybd_event(byte k,byte s,uint f,UIntPtr x);
[DllImport(~user32.dll~)]static extern uint SendInput(uint n,byte[] i,int s);
[DllImport(~user32.dll~)]static extern bool FlashWindowEx(IntPtr[] i);
[DllImport(~user32.dll~)]static extern bool RegisterHotKey(IntPtr h,int i,uint m,uint k);
[DllImport(~user32.dll~)]static extern bool UnregisterHotKey(IntPtr h,int i);
[StructLayout(LayoutKind.Sequential)]public struct Msg{public IntPtr h;public uint m;public IntPtr w;public IntPtr l;public uint t;public int x;public int y;}
[DllImport(~user32.dll~)]static extern int GetMessageW(out Msg g,IntPtr h,uint a,uint b);
[DllImport(~user32.dll~)]static extern bool PeekMessageW(out Msg g,IntPtr h,uint a,uint b,uint r);
[DllImport(~user32.dll~)]static extern bool PostThreadMessageW(uint t,uint m,IntPtr w,IntPtr l);
[DllImport(~user32.dll~)]static extern short GetKeyState(int k);
[DllImport(~kernel32.dll~)]static extern uint GetCurrentThreadId();
[DllImport(~kernel32.dll~)]static extern bool SetProcessWorkingSetSize(IntPtr p,IntPtr a,IntPtr b);
public static void Slim(){GC.Collect();SetProcessWorkingSetSize(new IntPtr(-1),new IntPtr(-1),new IntPtr(-1));}
[DllImport(~dwmapi.dll~)]static extern int DwmGetWindowAttribute(IntPtr h,int a,out int v,int n);
static Dictionary<uint,string[]> names=new Dictionary<uint,string[]>();
static string Clean(string s){StringBuilder b=new StringBuilder();foreach(char c in s??~~)b.Append(char.IsControl(c)?(char)32:c);return b.ToString().Trim();}
static string[] Who(uint p){string[] r;if(names.TryGetValue(p,out r))return r;r=new string[]{~~,~~};try{Process q=Process.GetProcessById((int)p);r[0]=Clean(q.ProcessName);try{r[1]=Clean(q.MainModule.FileVersionInfo.FileDescription);}catch(Exception){}}catch(Exception){}names[p]=r;return r;}
public static string List(){List<string> o=new List<string>();List<uint> seen=new List<uint>();IntPtr fg=GetForegroundWindow();
EnumWindows(delegate(IntPtr h,IntPtr l){
if(!IsWindowVisible(h))return true;int x=GetWindowLong(h,-20);bool app=(x&0x40000)!=0;
if(!app&&((x&0x80)!=0||(x&0x08000000)!=0||GetWindow(h,4)!=IntPtr.Zero))return true;
int k=0;if(DwmGetWindowAttribute(h,14,out k,4)==0&&k!=0)return true;
StringBuilder t=new StringBuilder(300);GetWindowTextW(h,t,300);string n=Clean(t.ToString());if(n.Length==0)return true;
StringBuilder c=new StringBuilder(80);GetClassNameW(h,c,80);string z=c.ToString();if(z==~Progman~||z==~WorkerW~||z==~Shell_TrayWnd~||z==~Shell_SecondaryTrayWnd~)return true;
uint p;GetWindowThreadProcessId(h,out p);seen.Add(p);string[] w=Who(p);string s=((char)31).ToString();
o.Add(h.ToInt64()+s+w[0]+s+w[1]+s+(IsIconic(h)?1:0)+s+(h==fg?1:0)+s+n);return true;},IntPtr.Zero);
foreach(uint q in new List<uint>(names.Keys))if(!seen.Contains(q))names.Remove(q);
o.Sort(StringComparer.Ordinal);return string.Join(((char)30).ToString(),o.ToArray());}
static bool Front(IntPtr h){IntPtr f=GetForegroundWindow();return f==h||(f!=IntPtr.Zero&&GetWindow(f,4)==h);}
static bool Seen(IntPtr h){if(!IsWindowVisible(h)||IsIconic(h))return false;IntPtr f=GetForegroundWindow();IntPtr i=h;for(int n=0;n<500;n++){i=GetWindow(i,3);if(i==IntPtr.Zero)return true;if(i==f)return false;}return false;}
static void Quiet(IntPtr h){IntPtr[] i=new IntPtr[IntPtr.Size==8?4:5];i[0]=new IntPtr(i.Length*IntPtr.Size);i[1]=h;FlashWindowEx(i);}
static bool Ask(IntPtr h){int n=IntPtr.Size==8?40:28;SendInput(1,new byte[n],n);SetForegroundWindow(h);for(int i=0;i<8&&!Front(h);i++)System.Threading.Thread.Sleep(25);return Front(h);}
static int Raise(IntPtr h){int n=0;bool up=Front(h);while(!up&&n<2){n++;up=Ask(h);}
if(!up){n++;keybd_event(0x12,0,0,UIntPtr.Zero);SetForegroundWindow(h);keybd_event(0x12,0,2,UIntPtr.Zero);System.Threading.Thread.Sleep(60);up=Front(h);}
if(IsIconic(h)){ShowWindowAsync(h,9);for(int i=0;i<12&&IsIconic(h);i++)System.Threading.Thread.Sleep(25);}
if(!Seen(h)&&(GetWindowLong(h,-20)&8)==0){SetWindowPos(h,new IntPtr(-1),0,0,0,0,0x4053);SetWindowPos(h,new IntPtr(-2),0,0,0,0,0x4053);}
if(!Front(h)){n++;Ask(h);}
Quiet(h);return Front(h)?n:9;}
[DllImport(~user32.dll~)]static extern bool SetProcessDPIAware();
[DllImport(~user32.dll~)]static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
class Rig{public DmBar bar;public DmEdge rim,wall;}static Rig[] rigs=new Rig[10];static int turn;static long[] more=new long[10];
static string Tag(int n){return n==0?~~:~>~+n+~ ~;}
static DmBox box,peep;static volatile bool hold,again;static System.Threading.ManualResetEvent boxed=new System.Threading.ManualResetEvent(false);
delegate void Ev(IntPtr k,uint e,IntPtr h,int o,int c,uint t,uint m);
[DllImport(~user32.dll~)]static extern IntPtr SetWinEventHook(uint a,uint b,IntPtr m,Ev p,uint q,uint t,uint f);
static Ev fore;static long home;static int rising;
static bool Desk(IntPtr h){StringBuilder c=new StringBuilder(80);GetClassNameW(h,c,80);string z=c.ToString();return z==~Progman~||z==~WorkerW~;}
static void Fore(IntPtr k,uint e,IntPtr h,int o,int c,uint t,uint m){if(e==3)foreach(Rig g in rigs)if(g!=null){g.rim.Again();g.wall.Again();}if(e==3&&Desk(h))foreach(long v in more){IntPtr w=new IntPtr(v);if(v!=0&&IsWindow(w)){if(IsIconic(w)||!IsWindowVisible(w))ShowWindowAsync(w,4);SetWindowPos(w,IntPtr.Zero,0,0,0,0,0x4053);}}if(home!=0&&(Desk(h)||e==0x16&&h.ToInt64()==home)&&System.Threading.Interlocked.Exchange(ref rising,1)==0){System.Threading.Thread r=new System.Threading.Thread(Rise);r.IsBackground=true;r.Start();}}
static void Rise(){try{for(int i=0;i<4;i++){System.Threading.Thread.Sleep(i==0?200:350);IntPtr t=new IntPtr(home),f=GetForegroundWindow();if(t==IntPtr.Zero||!IsWindow(t)||!(Desk(f)||f==IntPtr.Zero||f==t&&IsIconic(t))||Seen(t))break;Raise(t);}}catch(Exception){}System.Threading.Interlocked.Exchange(ref rising,0);}
static Rig Build(int n){Rig a=new Rig();string s=Tag(n);DmBar r=new DmBar();r.Pick=delegate(int i){Tell(s+~X~+i);};r.Bare=delegate{Tell(s+~X-1~);};r.Pk=peep;r.Hint=delegate(int i){turn=n;Tell(s+~P~+i);};DmEdge g=new DmEdge();g.N=n;g.Bar=r;g.Desk=Desk;g.Ask=delegate{Tell(s+~B~+g.Side+(g.Seen()?~o~:~~));};DmEdge y=new DmEdge();y.N=n;y.Bar=r;y.Desk=Desk;y.Main=g;if(r.Handle==IntPtr.Zero||g.Handle==IntPtr.Zero||y.Handle==IntPtr.Zero)return null;a.bar=r;a.rim=g;a.wall=y;return a;}
static void Stage(){try{SetProcessDPIAware();try{SetThreadDpiAwarenessContext(new IntPtr(-4));}catch(Exception){}fore=Fore;SetWinEventHook(3,3,IntPtr.Zero,fore,0,0,0);SetWinEventHook(0x16,0x16,IntPtr.Zero,fore,0,0,0);DmBox b=new DmBox();b.Pick=delegate(int i){Tell(~C~+i);again=true;b.Off();};DmBox q=new DmBox();q.Pick=delegate(int i){Tell(Tag(turn)+~D~+i);q.Off();};q.Kill=delegate(int i){Tell(Tag(turn)+~Y~+i);};q.Gone=delegate{Tell(Tag(turn)+~Z~);};if(q.Handle!=IntPtr.Zero){peep=q;rigs[0]=Build(0);}if(b.Handle!=IntPtr.Zero)box=b;boxed.Set();Application.Run();}catch(Exception){box=null;boxed.Set();}}
static void Warm(){if(warm)return;warm=true;System.Threading.Thread t=new System.Threading.Thread(Stage);t.SetApartmentState(System.Threading.ApartmentState.STA);t.IsBackground=true;t.Start();}
static bool warm;
static void Shut(){hold=false;DmBox b=box;if(b!=null)b.BeginInvoke(new MethodInvoker(b.Off));}
static bool Paint(string s){Warm();if(!boxed.WaitOne(4000)||box==null)return false;bool ok=false;box.Invoke(new MethodInvoker(delegate{try{if(hold)box.Put(s,Screen.FromHandle(GetForegroundWindow()).WorkingArea);ok=true;}catch(Exception){box.Off();}}));return ok;}
static bool Strip(int n,long v){if(v%10!=0)Warm();if(!warm)return true;if(!boxed.WaitOne(4000)||peep==null)return false;peep.BeginInvoke(new MethodInvoker(delegate{try{if(rigs[n]==null){if(v%10==0)return;rigs[n]=Build(n);}Rig g=rigs[n];if(g==null)return;IntPtr h=new IntPtr(v/10);int e=(int)(v%10);g.rim.Set(h,e);g.wall.Set(h,e);}catch(Exception){}}));return true;}
static int Of(ref string s){if(s.Length<3||s[0]!=(char)64)return 0;int n=s[1]-48;s=s.Substring(3);return n<0||n>9?0:n;}
static bool Lay(string s){Rig g=rigs[Of(ref s)];if(g==null)return false;bool ok=false;g.rim.Invoke(new MethodInvoker(delegate{try{if(g.rim.Side>0)g.bar.Put(s,g.rim.Side,g.rim.Spot);ok=true;}catch(Exception){g.bar.Off();}}));return ok;}
static bool Peep(string s){Warm();if(!boxed.WaitOne(4000)||peep==null)return false;bool ok=false;int n=Of(ref s);peep.Invoke(new MethodInvoker(delegate{try{if(s.Length<2)peep.Off();else{turn=n;Rig g=rigs[n];peep.Base=g==null?Screen.PrimaryScreen.Bounds.Location:g.rim.Spot.Location;peep.Put(s,Rectangle.Empty);}ok=true;}catch(Exception){peep.Off();}}));return ok;}
static uint loop;static bool got;static System.Threading.AutoResetEvent done=new System.Threading.AutoResetEvent(false);
static void Tell(string s){Console.Out.WriteLine(s);Console.Out.Flush();}
static bool Held(){Msg g;PeekMessageW(out g,IntPtr.Zero,0,0,0);return GetKeyState(0x11)<0;}
static void Pressed(int d){try{Process.GetCurrentProcess().PriorityClass=ProcessPriorityClass.Normal;}catch(Exception){}IntPtr f=GetForegroundWindow();hold=true;again=false;Tell(~K~+d+~ ~+f.ToInt64());Stopwatch w=Stopwatch.StartNew();bool up=false;Msg g;
while(Held()&&w.ElapsedMilliseconds<60000){if(PeekMessageW(out g,IntPtr.Zero,0x312,0x312,1)){if(again){again=false;up=false;w=Stopwatch.StartNew();f=GetForegroundWindow();}Tell(~K~+g.w.ToInt64()+~ ~+f.ToInt64());}
if(!up&&w.ElapsedMilliseconds>130){up=true;Tell(~H~);}System.Threading.Thread.Sleep(12);}Shut();Tell(~U~);}
static void Keys(){Msg g;PeekMessageW(out g,IntPtr.Zero,0,0,0);loop=GetCurrentThreadId();done.Set();
while(GetMessageW(out g,IntPtr.Zero,0,0)>0){if(g.m==0x8001){UnregisterHotKey(IntPtr.Zero,1);UnregisterHotKey(IntPtr.Zero,2);int k=g.w.ToInt32();uint v=k==2?0xE2u:k==3?0x70u:9u;got=k==0||RegisterHotKey(IntPtr.Zero,1,0x4002,v);if(k!=0&&got)RegisterHotKey(IntPtr.Zero,2,0x4006,v);done.Set();}else if(g.m==0x312)Pressed(g.w.ToInt32());}}
static bool Hot(int k){if(k!=0)Warm();if(loop==0){if(k==0)return true;System.Threading.Thread t=new System.Threading.Thread(Keys);t.IsBackground=true;t.Priority=System.Threading.ThreadPriority.Highest;t.Start();if(!done.WaitOne(3000))return false;}
got=false;done.Reset();return PostThreadMessageW(loop,0x8001,new IntPtr(k),IntPtr.Zero)&&done.WaitOne(3000)&&got;}
public static string Act(string line){if(line.Length>2&&(line[0]==(char)115||line[0]==(char)98||line[0]==(char)106)&&line[1]==(char)32){int e=line.IndexOf((char)32,2);string y=line.Substring(e+1);return ~A~+line.Substring(2,e-2)+((line[0]==(char)98?Lay(y):line[0]==(char)106?Peep(y):Paint(y))?~ 1~:~ 0~);}
string[] a=line.Split((char)32);long v;if(a.Length!=3||!long.TryParse(a[1],out v))return ~~;IntPtr h=new IntPtr(v);bool ok=IsWindow(h);
if(a[0].Length==2&&a[0][0]==(char)107)return ~A~+a[2]+(Hot(a[0][1]-48)?~ 1~:~ 0~);
if(a[0].Length==2&&a[0][1]>(char)47&&a[0][1]<(char)58){int n=a[0][1]-48;if(a[0][0]==(char)116)return ~A~+a[2]+(Strip(n,v)?~ 1~:~ 0~);if(a[0][0]==(char)101){more[n]=v;if(v!=0)Warm();return ~A~+a[2]+~ 1~;}}
if(a[0]==~d~){home=v;if(v!=0)Warm();return ~A~+a[2]+~ 1~;}
if(a[0]==~i~){DmBox b=box;if(b!=null)b.BeginInvoke(new MethodInvoker(delegate{b.Go((int)v);}));return ~A~+a[2]+~ 1~;}
if(a[0]==~g~&&(!ok||!IsWindowVisible(h)||IsIconic(h)))return ~A~+a[2]+~ 0~;
if(ok&&(a[0]==~f~||a[0]==~g~))return ~A~+a[2]+~ 1 ~+Raise(h);
else if(ok&&a[0]==~v~){Quiet(h);ok=Seen(h);}
else if(ok&&a[0]==~q~)Quiet(h);
else if(ok&&a[0]==~z~)SetWindowPos(h,new IntPtr(1),0,0,0,0,0x4013);
else if(ok&&a[0]==~o~){System.Threading.Thread.Sleep(150);if(!Front(h)&&!IsIconic(h)&&(GetWindowLong(h,-20)&8)!=0)ShowWindowAsync(h,6);}
else if(ok&&a[0]==~m~)ShowWindowAsync(h,6);
else if(ok&&a[0]==~c~)PostMessage(h,0x10,IntPtr.Zero,IntPtr.Zero);
return ~A~+a[2]+(ok?~ 1~:~ 0~);}
}`;
 const script=()=>`$ErrorActionPreference='Stop';try{[Console]::OutputEncoding=New-Object Text.UTF8Encoding $false}catch{};Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ('${CS.replace(/\n/g,' ')}' -replace '~',[string][char]34);if(-not $r){$r=New-Object IO.StreamReader([Console]::OpenStandardInput())};$t=$r.ReadLineAsync();$o='-';$z=0;while($true){if(++$z -eq 25){[DmWin]::Slim()};$n=[DmWin]::List();if($n -cne $o){$o=$n;[Console]::Out.WriteLine('W'+$n);[Console]::Out.Flush()};if($t.Wait(1000)){$c=$t.Result;if($null -eq $c){break};[Console]::Out.WriteLine([DmWin]::Act($c));[Console]::Out.Flush();$t=$r.ReadLineAsync();if($c -notmatch '^[sbij] '){Start-Sleep -Milliseconds 150}}}`;

 const LOAD="$r=New-Object IO.StreamReader([Console]::OpenStandardInput(),(New-Object Text.UTF8Encoding $false));.([ScriptBlock]::Create($r.ReadLine()))";   /* a command line may not be longer than 32767 letters */

 /* the second way, for computers that do not allow the first: plain Get-Process, one window for each program.
    It ends by itself once the program that started it is gone. */
 const plain=()=>`$ErrorActionPreference='Stop';try{[Console]::OutputEncoding=New-Object Text.UTF8Encoding $false}catch{};$q=0;try{$q=(Get-CimInstance Win32_Process -Filter ('ProcessId='+$PID)).ParentProcessId}catch{};$o='-';while(!$q -or (Get-Process -Id $q -ErrorAction SilentlyContinue)){$l=@(Get-Process | Where-Object {$_.MainWindowTitle} | ForEach-Object {$p=$_;$d='';try{$d=[string]$p.Description}catch{};('h'+[int64]$p.MainWindowHandle),$p.ProcessName,$d,'0','0',($p.MainWindowTitle -replace '[\\x00-\\x1f]',' ') -join [char]31});$n=$l -join [char]30;if($n -cne $o){$o=$n;[Console]::Out.WriteLine('W'+$n);[Console]::Out.Flush()};Start-Sleep -Seconds 2}`;
 /* and its three actions, through the accessibility interface of Windows */
 const DO={f:"if($p.Current.WindowVisualState -eq 'Minimized'){$p.SetWindowVisualState('Normal')};try{$w.SetFocus()}catch{};[void](New-Object -ComObject WScript.Shell).AppActivate($w.Current.ProcessId)",m:"$p.SetWindowVisualState('Minimized')",c:'$p.Close()'};
 const act1=(c,h)=>`powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes;$w=[Windows.Automation.AutomationElement]::FromHandle([IntPtr]${h});$p=$w.GetCurrentPattern([Windows.Automation.WindowPattern]::Pattern);${DO[c]}"`;

 let proc=null,d=null,list=[],state='off',way=1,why='',fails=0,seq=0,mine='',sig='',guard=0,told=false;const wait=new Map();
 const HIDE=/^(TextInputHost|SearchHost|StartMenuExperienceHost|ShellExperienceHost|LockApp|powershell|ShellHost)$/i;
 /* signs for well-known programs; the rest are guessed from their name */
 const SIGN={chrome:'globe',msedge:'globe',firefox:'globe',opera:'globe',brave:'globe',explorer:'drive',claude:'ask',discord:'chat',steam:'game',steamwebhelper:'game',spotify:'music',code:'code',notepad:'note',winword:'text',excel:'grid',powerpnt:'image',mspaint:'image',photos:'image',outlook:'mail',taskmgr:'tune',systemsettings:'tune',windowsterminal:'code',cmd:'code',vlc:'play',whatsapp:'phone',calculatorapp:'calc'};
 const exe=x=>/([^\\]+)\.exe$/i.exec(x||'')?.[1].toLowerCase()||'';
 function dress(w){const e=w.exe.toLowerCase(),frame=e=='applicationframehost',own=!frame&&!!e&&S.apps.find(a=>exe(a.x)==e||fold(a.n)==e||e=='code'&&fold(a.n)=='vs code'||e=='steamwebhelper'&&fold(a.n)=='steam');
  return{...w,key:frame?'t'+w.title:e||'t'+w.title,n:own?own.n:e=='explorer'?t('File Explorer'):frame?w.title.split(' - ').pop():w.desc||(w.exe?w.exe[0].toUpperCase()+w.exe.slice(1):w.title),i:own?own.i:SIGN[e]||(frame&&/számológép|calculator/i.test(w.title)?'calc':frame&&/beállítások|gépház|settings/i.test(w.title)?'tune':guess(frame?w.title:w.desc||w.exe||w.title,'app'))}}
 function read(line){
  /* something at another screen: that window answers */
  if(line[0]=='>'){const n=+line[1];if(n)Screens.send(n,'line',line.slice(3));return}
  if(line[0]=='A'){const[,id,ok,n]=/^A(\d+) ([01])(?: (\d))?/.exec(line)||[];if(n)raised=(raised+n).slice(-12);wait.get(+id)?.(ok=='1');wait.delete(+id);return}
  /* the shortcut that works in every program: K pressed (forward or back, and who is in front), H held for a moment, C a picture was clicked, U Ctrl was let go */
  if(line[0]=='K'){const[,k,f]=/^K([12]) (-?\d+)$/.exec(line)||[];if(k)Switch.open(k=='2'?-1:1,'far','',f==mine?'':f);return}if(line[0]=='H')return Switch.show();if(line[0]=='C')return Switch.pick(+line.slice(1));if(line[0]=='U')return Switch.end();
  /* the mouse is at the edge of the screen over another program: B (o: this window shows there as well); X: a button of the taskbar shown there */
  if(line[0]=='B')return Edge.show(+line[1]||1,false,line[2]=='o');if(line[0]=='X')return Edge.hit(+line.slice(1));
  /* the small pictures over the taskbar (js/peek.js): P the mouse rests on a button there, D a picture was clicked, Y its X, Z they are gone */
  if(line[0]=='P')return Peek.far(+line.slice(1));if(line[0]=='D')return Peek.pick(+line.slice(1));if(line[0]=='Y')return Peek.shut(+line.slice(1));if(line[0]=='Z')return Peek.gone();
  if(line[0]!='W')return;if(!SCR){heard=line;Screens.all('run',{st:'on',way,l:line})}if(state!='on'){state='on';setTimeout(()=>calm(refresh))}
  list=line.slice(1).split('\x1e').filter(Boolean).map(r=>{const[id,e,desc,min,fg,...n]=r.split('\x1f');return{id,exe:e||'',desc:desc||'',min:min=='1',fg:fg=='1',title:n.join(' ')}}).filter(w=>/^h?-?\d+$/.test(w.id)&&!HIDE.test(w.exe)&&!Screens.list.some(s=>s.n&&s.h==w.id));
  /* this app's own window does not belong on its own taskbar */
  const me=list.find(w=>w.title==document.title)||(document.hasFocus()?list.find(w=>w.fg&&/claude/i.test(w.exe)&&w.title!='Claude'):null);if(SCR)mine=Screens.handle;else if(me)mine=me.id;{const f=list.find(w=>w.fg);if(f&&f.id!=mine){ahead=f.id;Switch.touch('x:'+f.id)}if(rest){if(f?.id!=mine)rest=1;else if(rest==1){rest=0;desk()}}}
  far();const gs=groups();if(known)added=gs.findLast(g=>!known.has(g.key))?.key||added;known=new Set(gs.map(g=>g.key));const s=gs.map(g=>g.key+g.n+g.w.map(w=>w.id+w.title+w.min)).join('|');if(s!=sig){sig=s;show();Peek.sync()}}
 /* asks for the shortcut, or gives it back: not while locked. In a game too, except Ctrl+Tab: there it means crouch and scoreboard */
 const HOT={tab:1,lt:2,f1:3,off:0};let hot='0|',hotno='';
 async function keys(){if(SCR||!proc||way!=1||state!='on'||!mine)return;const k=S.locked||S.hot=='tab'&&Game.play?0:HOT[S.hot]||0,p=proc,now=k+'|'+(k?mine:'');if(now==hot)return;hot=now;const ok=await tell('k'+k,mine);if(proc!=p||!k)return;
  if(ok)hotno='';else if(hotno!=S.hot){hotno=S.hot;toast(t('{k} already belongs to another program. Choose another one in Settings.',{k:hotName()}),{title:t('Switch window'),kind:'run',acts:[{n:t('Settings'),p:1,f:()=>openWin('settings',{cat:'keys'})}]})}}
 /* when the desktop of Windows would come up, this window comes instead (S.deskup). Not in a game, not for a moment
    after this window made room for a program (pause), and not after "Minimize" until it is used again (rest) */
 let low_=false,put='0',rest=0,pause=0,rim='0';
 const strip=()=>{if(!proc||way!=1||state!='on'||!mine)return;const k=S.edgebar&&!S.locked&&!Game.play?mine+({top:2,left:3,right:4}[side()]||1):'0';if(k!=rim){rim=k;tell('t'+SCR,k)}far()};
 /* while another program is in front only the helper brings the taskbar up, never the mouse itself: two of them would come */
 const far=()=>{const f=rim!='0'&&!document.hasFocus()&&list.find(w=>w.fg);$('os').classList.toggle('far',!!f&&f.id!=mine&&!Screens.near)};window.addEventListener('focus',()=>$('os').classList.remove('far'));
 function desk(){if(!proc||way!=1||state!='on'||!mine)return;if(SCR){const k=S.deskup&&!Game.on?mine:'0';if(k!=put){if(put=='0'&&!low_){low_=true;tell('z',mine)}put=k;tell('e'+SCR,k)}return}const k=S.deskup&&!Game.on&&!rest&&Date.now()>=pause?mine:'0';if(k==put)return;put=k;return tell('d',k)}
 function yield_(hand){if(hand)rest=2;else{pause=Date.now()+1e4;setTimeout(desk,10100)}return Promise.race([desk(),nap(500)])}
 const hotName=()=>({tab:'Ctrl+Tab',lt:'Ctrl+Í',f1:'Ctrl+F1'})[S.hot]||'';setInterval(()=>{keys();desk();strip()},1000);
 let known=null,added='',raised='';const draw=()=>{drawBar();drawStart(true);if(added){$('bar').querySelector(`.run [data-v="${CSS.escape(added)}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'});added=''}},show=()=>calm(draw);
 function groups(){const m=new Map();for(const w of list)if(w.id!=mine){const x=dress(w);m.has(x.key)?m.get(x.key).w.push(x):m.set(x.key,{key:x.key,n:x.n,i:x.i,w:[x]})}return[...m.values()]}
 function kill(){$('os').classList.remove('far');const p=proc;proc=null;hot='0|';put=rim='0';Switch.end(true);Peek.gone();clearTimeout(guard);if(p){p.stdin?.end?.()?.catch?.(()=>{});p.kill?.()?.catch?.(()=>{})}}
 function stop(){kill();list=[];sig='';if(state!='fail')state='off';off_()}
 /* called when the setting or the permission changes */
 function sync(desk,perm){d=desk||d;const on=!!d&&S.runbar&&perm=='granted';if(!on){if(proc||list.length){stop();show()}return}if(!proc&&state!='fail'&&!later)start()}
 let later=0,heard='';const off_=()=>{heard='';if(!SCR)Screens.all('run',{st:state,way,why})};
 /* a window on another screen has no helper of its own: it hears what the one of the main window says, and asks it */
 if(SCR){Screens.hear('run',o=>{if(!proc)return;way=o.way;why=o.why||'';if(o.l!=null)return read(o.l);state=o.st=='on'?'wait':o.st;put=rim='0';list=[];sig='';show();refresh()});Screens.hear('line',l=>{if(proc)read(l)})}
 else{Screens.hear('rsend',s=>proc?send(n=>String(s).replace('\x01',n)):false);Screens.hear('rhello',(v,n)=>Screens.send(n,'run',heard?{st:'on',way,l:heard}:{st:state,way,why}))}
 function start(){if(SCR){proc={};state='wait';return Screens.send(0,'rhello')}state='wait';let buf='',err='',seen=0;const w=way;let p;
  /* one way did not work: the second one, then three tries of that, then say why */
  const end=m=>{if(proc!=p)return;kill();list=[];sig='';
   m=(err.trim()||m).replace(/\s+/g,' ').slice(0,400);const quick=!seen||Date.now()-seen<8000;if(!quick)fails=0;else why=(why&&w==2&&!why.includes('2: ')?why+' | ':w==2&&why?why.split(' | ')[0]+' | ':'')+w+': '+m;
   if(quick&&w==1&&(!seen||++fails>1)){way=2;fails=0}else if(quick&&w==2)fails++;
   if(fails>=3){state='fail';off_();show();refresh();if(!told){told=true;toast(t('The open programs could not be listed.')+' '+why.slice(0,160),{title:t('Open programs on the taskbar'),kind:'run',stay:true,acts:[{n:t('Settings'),p:1,f:()=>openWin('settings',{cat:'desk'})}]})}return}
   state='wait';clearTimeout(later);later=setTimeout(()=>{later=0;if(!proc)sync(null,WinApp.perm)},1500*fails+100);show()};
  try{p=d.childProcess.spawn('powershell.exe',['-NoProfile','-NonInteractive',...(w==1?['-InputFormat','None']:[]),'-Command',w==1?LOAD:plain()]);if(w==1)p.stdin.write(script()+'\n')?.catch?.(()=>{})}catch(e){proc=p=null;return end(String(e.message||e))}proc=p;
  p.stdout?.on('data',s=>{if(proc!=p)return;buf+=s;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).replace(/^\uFEFF|\r$/g,'');buf=buf.slice(i+1);if(l[0]=='W'){seen||=Date.now();clearTimeout(guard)}read(l)}});
  p.stderr?.on('data',s=>{if(err.length<2000)err+=s});
  p.on('exit',c=>setTimeout(()=>end('PowerShell, '+c),50));p.on('error',e=>end(String(e?.message||e)));guard=setTimeout(()=>end(t('No answer in {n} seconds',{n:25})),25000)}
 /* resolves true when Windows did it, false when the window is gone or nobody answered */
 const tell=(c,id)=>/^h\d+$/.test(id)?d.childProcess.exec(act1(c,id.slice(1)),{timeout:15000}).then(r=>r.code===0,()=>false):/^-?\d+$/.test(id)?send(n=>`${c} ${id} ${n}`):Promise.resolve(false);
 const at_=SCR?'@'+SCR+' ':'';
 const send=f=>SCR?Screens.ask(0,'rsend',f('\x01')):new Promise(ok=>{if(!proc?.stdin)return ok(false);const n=++seq;wait.set(n,ok);setTimeout(()=>{if(wait.delete(n))ok(false)},3000);proc.stdin.write(f(n)+'\n')?.catch?.(()=>{if(wait.delete(n))ok(false)})});
 /* the switcher over other programs: the helper draws it, with live pictures of their windows. l: {h,n,p} */
 const flat=s=>String(s).replace(/[\x00-\x1f]/g,' ').slice(0,120),rows=l=>l.map(r=>r.map(flat_).join('\x1f')).join('\x1e'),flat_=v=>typeof v=='string'&&v.length>200?v:flat(v),bar=(c,l)=>send(n=>`b ${n} ${at_}`+rows([c,...l])),box=(c,l)=>send(n=>`s ${n} `+rows([c,...l])),peep=(c,l)=>proc&&way==1?send(n=>`j ${n} ${at_}`+(c?rows([c,...l]):'')):Promise.resolve(false);
 const nap=ms=>new Promise(r=>setTimeout(r,ms));
 async function front(id){const used=lastUse;closePanels();if(S.top&&WinApp.bare)await WinApp.aside();
  if(!await tell('f',id))return say(t('This window could not be opened. It may be closed already.'));
  await nap(900);if(lastUse!=used)return;/* once more if Windows refused; a window that was minimized or put away since then stays so (g) */
  const again=()=>tell(/^h/.test(id)?'f':'g',id);
  if(document.hasFocus()&&WinApp.bare&&!S.top){if(!await again())return;await nap(700);if(lastUse==used&&document.hasFocus()&&!document.hidden&&!await Running.seen(id)&&await again()&&!await Running.seen(id)){await WinApp.away();await again()}}
  if(lastUse==used&&!/^h/.test(id))tell('q',id)}
 const act=async(c,id)=>{if(!await tell(c,id))say(t('Windows could not do this.'))};
 /* the click on a button takes the focus from the program: which one was in front just before it */
 let ahead='',focusAt=0,was='';window.addEventListener('focus',()=>focusAt=Date.now());window.addEventListener('blur',()=>ahead='');
 document.addEventListener('pointerdown',e=>{was=e.target.closest?.('#bar [data-act=ext]')&&(!document.hasFocus()||Date.now()-focusAt<400)?ahead:''},true);
 /* what a click and a right click on a button do; the program in front goes away, as on the taskbar of Windows */
 function press(key,r){const g=groups().find(g=>g.key==key),w=was;was='';if(!g)return;if(w&&g.w.length==1&&g.w[0].id==w)return act('m',w);g.w.length==1?front(g.w[0].id):choose(r,g)}
 /* the list of windows opens next to the taskbar, not over it */
 function choose(r,g){menu(r.left,r.top,g.w.map(w=>({n:w.title,i:g.i,f:()=>front(w.id)})));const b=$('bar').getBoundingClientRect(),m=$('menu'),z=m.getBoundingClientRect(),s=side(),c=(v,q)=>Math.max(8,Math.min(v,q-8));
  if(s=='bottom')m.style.top=c(b.top-z.height-8,innerHeight-z.height)+'px';else if(s=='top')m.style.top=b.bottom+8+'px';else m.style.left=c(s=='left'?b.right+8:b.left-z.width-8,innerWidth-z.width)+'px'}
 function items(key){const g=groups().find(g=>g.key==key);if(!g)return null;const one=g.w.length==1;
  return[...(one?[{n:t('Bring to front'),i:'max',f:()=>front(g.w[0].id)},{n:t('Minimize'),i:'min',dis:g.w[0].min,f:()=>act('m',g.w[0].id)}]:g.w.map(w=>({n:w.title,i:g.i,f:()=>front(w.id)}))),'-',{n:t('Volume by program'),i:'vol',f:()=>openWin('vol')},{n:t(one?'Close window':'Close all windows'),i:'x',f:()=>g.w.forEach(w=>act('c',w.id))}]}
 /* where the real icon of a window's program is, for js/own.js */
 const from=w=>/^explorer$/i.test(w.exe)?null:/^applicationframehost$/i.test(w.exe)?'':'e:'+w.exe;
 const html=()=>groups().map(g=>`<button data-act="ext" data-v="${esc(g.key)}" class="${g.w.every(w=>w.min)?'min':''}" aria-label="${esc(g.n)}${g.w.length>1?', '+g.w.length:''}">${orb(g.i,g.w.length>1?`<b class="num">${g.w.length}</b>`:'',g.n,from(g.w[0]))}</button>`).join('');
 return{sync,from,front,keys,desk,strip,bar,get fg(){return list.find(w=>w.fg)?.id||''},yield:yield_,box,boxAt:i=>tell('i',String(i)),home:()=>mine?tell('f',mine):Promise.resolve(false),get hot(){return hot},peep,get me(){return mine},shut:id=>act('c',id),seen:id=>/^-?\d+$/.test(id)?tell('v',id):Promise.resolve(false),quiet:id=>/^-?\d+$/.test(id)?tell('q',id):Promise.resolve(false),low:()=>mine?tell('m',mine):Promise.resolve(false),/* a game that lies above every other window would still cover the one chosen instead of it */out:id=>/^-?\d+$/.test(id)?tell('o',id):Promise.resolve(false),raise:id=>tell('f',id),small:id=>tell('m',id),raw:()=>state=='on'?list.filter(w=>w.id!=mine&&w.title!=document.title):[],press,items,html,groups,script,plain,get state(){return state},get way(){return way},get why(){return why},retry(){fails=0;way=1;why='';told=false;clearTimeout(later);later=0;state='off';stop();sync(null,WinApp.perm);refresh()},
  /* what to send along when it does not work: no window titles, only the state */
  info:()=>`${VERSION} | ${WinApp.perm||'-'} | ${S.runbar?'on':'off'} | ${state} | ${way} | ${groups().length} | ${why||'-'} | ${WinApp.trace||'-'} | up ${raised||'-'} | ${side()} ${S.style} ${innerWidth}x${innerHeight} ${$('bar').querySelectorAll('.run button').length}`}
})();

/* the row in Settings */
function runRow(){if(!WinApp.on)return`<p class="mute">${t('Works only in the Windows app.')}</p>`;const g=WinApp.perm,n=Running.groups().length,st=Running.state;
 const b=(a,i,n,p)=>`<button ${p?'class="p"':''} data-act="${a}">${ic(i)}${t(n)}</button>`;let m='',h='';
 if(S.runbar){if(g=='prompt'){m=t('Starting programs is not allowed yet.');h=b('wallow','check','Allow',1)}
  else if(g=='denied'){m=t('Starting programs is not allowed yet.');h=b('wman','tune','Permissions',1)}
  else if(g!='granted')m=t('Claude does not allow starting programs in this window right now. Check that you are signed in, then open the app again.');
  else if(st=='fail'){m=t('Windows did not return the open windows.')+' '+Running.why;h=b('runretry','undo','Try again',1)}
  else m=st=='on'?t(n==1?'Working: 1 open program':'Working: {n} open programs',{n})+(Running.way==2?'. '+t('Simple mode: one window for each program.'):''):t('Asking Windows for the open programs…')}
 return`<label class="row swr"><span class="grow">${t('Show open programs')}</span><input type="checkbox" role="switch" data-set="runbar" ${S.runbar?'checked':''}></label>`+(m?`<p class="${st=='on'||g=='granted'&&st!='fail'?'mute':'hi'}">${esc(m)}</p>`:'')+(S.runbar?`<div class="row wrap">${h}${b('runinfo','copy','Copy details')}</div>`:'')}
