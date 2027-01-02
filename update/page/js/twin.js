'use strict';
/* =====================================================================
   Twin: this desktop on the other screens (Windows app only).

   This window covers the main screen. On each of the others a hidden
   helper lays a window over the desktop of Windows, below every program,
   and shows there what this page draws for it: the same background and
   the same clock and date, at the size of that screen. A moving
   background stands still there. Icons and widgets stay on the main screen.
   Nothing of Windows is changed; without this app the windows are gone.

   S.twin: clock (background and clock), bg (background only) or off.
   ===================================================================== */
const Twin=(()=>{
 const CS=String.raw`using System;using System.IO;using System.Text;using System.Drawing;using System.Drawing.Drawing2D;using System.Drawing.Imaging;using System.Windows.Forms;using System.Collections.Generic;using System.Runtime.InteropServices;using System.Threading;
public class DmBack:Form{
[StructLayout(LayoutKind.Sequential)] struct WP{public IntPtr h,after;public int x,y,w,t;public uint f;}
public Bitmap A,B;public Point P;public Rectangle R;public static bool Own;
public DmBack(Rectangle r){R=r;FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;AutoScaleMode=AutoScaleMode.None;SetStyle(ControlStyles.UserPaint|ControlStyles.AllPaintingInWmPaint|ControlStyles.Opaque,true);}
protected override bool ShowWithoutActivation{get{return true;}}
protected override CreateParams CreateParams{get{CreateParams q=base.CreateParams;q.ExStyle|=0x08000080;q.X=R.X;q.Y=R.Y;q.Width=R.Width;q.Height=R.Height;return q;}}
protected override void WndProc(ref Message m){if(m.Msg==0x21){m.Result=new IntPtr(3);return;}if(m.Msg==0x2E0){m.Result=IntPtr.Zero;return;}
if(m.Msg==0x46&&!Own){WP p=(WP)Marshal.PtrToStructure(m.LParam,typeof(WP));p.f|=4;Marshal.StructureToPtr(p,m.LParam,false);}base.WndProc(ref m);}
protected override void OnPaint(PaintEventArgs e){Rectangle c=e.ClipRectangle;if(c.Width<1||c.Height<1||A==null)return;using(Bitmap t=new Bitmap(c.Width,c.Height,PixelFormat.Format24bppRgb)){using(Graphics g=Graphics.FromImage(t)){g.InterpolationMode=InterpolationMode.NearestNeighbor;g.PixelOffsetMode=PixelOffsetMode.Half;g.DrawImage(A,new Rectangle(0,0,c.Width,c.Height),c,GraphicsUnit.Pixel);if(B!=null)g.DrawImage(B,new Rectangle(P.X-c.X,P.Y-c.Y,B.Width,B.Height),new Rectangle(0,0,B.Width,B.Height),GraphicsUnit.Pixel);}
e.Graphics.DrawImage(t,c,new Rectangle(0,0,c.Width,c.Height),GraphicsUnit.Pixel);}}
public Rectangle Spot{get{return B==null?Rectangle.Empty:new Rectangle(P,B.Size);}}
protected override void Dispose(bool d){if(A!=null)A.Dispose();if(B!=null)B.Dispose();A=B=null;base.Dispose(d);}
}
public static class DmTwin{
[StructLayout(LayoutKind.Sequential)] struct RC{public int l,t,r,b;}
[StructLayout(LayoutKind.Sequential)] struct MI{public int n;public RC m,w;public uint f;}
delegate bool Mon(IntPtr m,IntPtr d,IntPtr r,IntPtr l);delegate void Ev(IntPtr h,uint e,IntPtr w,int o,int c,uint t,uint m);
[DllImport(~user32.dll~)] static extern bool EnumDisplayMonitors(IntPtr d,IntPtr r,Mon f,IntPtr l);
[DllImport(~user32.dll~)] static extern bool GetMonitorInfoW(IntPtr m,ref MI i);
[DllImport(~user32.dll~)] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
[DllImport(~user32.dll~)] static extern IntPtr SetWinEventHook(uint a,uint b,IntPtr m,Ev f,uint p,uint t,uint g);
[DllImport(~user32.dll~)] static extern bool UnhookWinEvent(IntPtr h);
[DllImport(~user32.dll~)] static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);
[DllImport(~user32.dll~)] static extern IntPtr GetWindow(IntPtr h,uint c);
[DllImport(~user32.dll~)] static extern bool IsWindowVisible(IntPtr h);
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)] static extern int GetClassNameW(IntPtr h,StringBuilder s,int n);
public static string Pre=~~;static Form root;static ManualResetEvent ready=new ManualResetEvent(false);static Dictionary<string,DmBack> L=new Dictionary<string,DmBack>();static System.Windows.Forms.Timer t;static Ev fore;static string was=~?~;
static void Tell(string x){Console.Out.WriteLine(Pre+x);Console.Out.Flush();}
static string Key(Rectangle r){return r.X+~,~+r.Y+~,~+r.Width+~,~+r.Height;}
static string Look(){List<string> o=new List<string>();EnumDisplayMonitors(IntPtr.Zero,IntPtr.Zero,delegate(IntPtr m,IntPtr d,IntPtr r,IntPtr l){MI i=new MI();i.n=Marshal.SizeOf(typeof(MI));if(GetMonitorInfoW(m,ref i)&&(i.f&1)==0)o.Add(Key(Rectangle.FromLTRB(i.m.l,i.m.t,i.m.r,i.m.b)));return true;},IntPtr.Zero);o.Sort(StringComparer.Ordinal);return string.Join(~;~,o.ToArray());}
static void Check(){string n=Look();if(n!=was){was=n;List<string> k=new List<string>(n.Split((char)59));foreach(string x in new List<string>(L.Keys))if(!k.Contains(x)){L[x].Close();L[x].Dispose();L.Remove(x);}Tell(~M~+n);}Low();}
static string Kind(IntPtr h){StringBuilder c=new StringBuilder(80);GetClassNameW(h,c,80);return c.ToString();}
static bool Base(IntPtr h){if(!IsWindowVisible(h))return false;string z=Kind(h);return z==~Progman~||z==~WorkerW~;}
static void Low(){foreach(DmBack f in L.Values){IntPtr h=f.Handle,top=IntPtr.Zero,i=h;for(int n=0;n<2000;n++){i=GetWindow(i,3);if(i==IntPtr.Zero)break;if(Base(i))top=i;}
if(top!=IntPtr.Zero){IntPtr a=GetWindow(top,3);Put(h,a==IntPtr.Zero?IntPtr.Zero:a);continue;}
bool gap=false;i=h;for(int n=0;n<2000;n++){i=GetWindow(i,2);if(i==IntPtr.Zero||Base(i))break;if(IsWindowVisible(i)&&!Mine(i)){gap=true;break;}}if(gap)Put(h,new IntPtr(1));}}
static bool Mine(IntPtr h){foreach(DmBack f in L.Values)if(f.Handle==h)return true;return false;}
static void Put(IntPtr h,IntPtr a){DmBack.Own=true;try{SetWindowPos(h,a,0,0,0,0,0x13);}finally{DmBack.Own=false;}}
static void Loop(){IntPtr k=IntPtr.Zero;try{try{SetThreadDpiAwarenessContext(new IntPtr(-4));}catch(EntryPointNotFoundException){}Form f=new Form();IntPtr h=f.Handle;t=new System.Windows.Forms.Timer();t.Interval=2000;t.Tick+=delegate{try{Check();}catch(Exception){}};fore=delegate{try{Low();}catch(Exception){}};k=SetWinEventHook(3,3,IntPtr.Zero,fore,0,0,0);root=f;ready.Set();Application.Run();}catch(Exception){}finally{if(k!=IntPtr.Zero)UnhookWinEvent(k);foreach(DmBack b in L.Values)b.Dispose();L.Clear();root=null;ready.Set();}}
static T On<T>(Func<T> f){Form r=root;if(r==null){ready.Reset();Thread h=new Thread(Loop);h.SetApartmentState(ApartmentState.STA);h.IsBackground=true;h.Start();ready.WaitOne(8000);r=root;}if(r==null)throw new Exception(~nowin~);return (T)r.Invoke(f);}
static Bitmap Pic(string q,PixelFormat p){using(MemoryStream m=new MemoryStream(Convert.FromBase64String(q)))using(Image i=Image.FromStream(m)){Bitmap b=new Bitmap(i.Width,i.Height,p);using(Graphics g=Graphics.FromImage(b)){g.PixelOffsetMode=PixelOffsetMode.Half;g.DrawImage(i,new Rectangle(0,0,b.Width,b.Height),new Rectangle(0,0,i.Width,i.Height),GraphicsUnit.Pixel);}return b;}}
public static string List(){return On<string>(delegate{t.Start();was=Look();return was;});}
public static string Back(string id,string q){return On<string>(delegate{string[] v=id.Split((char)44);Rectangle r=new Rectangle(int.Parse(v[0]),int.Parse(v[1]),int.Parse(v[2]),int.Parse(v[3]));if((~;~+Look()+~;~).IndexOf(~;~+id+~;~)<0)return ~0~;
Bitmap n=Pic(q,PixelFormat.Format24bppRgb);DmBack f;bool first=!L.TryGetValue(id,out f);if(first)f=new DmBack(r);Bitmap o=f.A;f.A=n;if(o!=null)o.Dispose();if(first){L[id]=f;DmBack.Own=true;try{f.Show();SetWindowPos(f.Handle,new IntPtr(1),r.X,r.Y,r.Width,r.Height,0x10);}finally{DmBack.Own=false;}Low();}f.Invalidate();return ~1~;});}
public static string Ink(string id,int x,int y,string q){return On<string>(delegate{DmBack f;if(!L.TryGetValue(id,out f))return ~0~;Rectangle a=f.Spot;Bitmap o=f.B;f.B=q.Length==0?null:Pic(q,PixelFormat.Format32bppPArgb);f.P=new Point(x,y);if(o!=null)o.Dispose();Rectangle b=f.Spot;if(a.Width>0)f.Invalidate(a);if(b.Width>0)f.Invalidate(b);return ~1~;});}
public static void Off(){Form r=root;if(r==null)return;try{r.BeginInvoke(new MethodInvoker(delegate{Application.ExitThread();}));}catch(Exception){}for(int i=0;i<40&&root!=null;i++)Thread.Sleep(25);}
}`;
 const BACK=String.raw`Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ('${CS}' -replace '~',[string][char]34);
[DmTwin]::Pre=$(if($dmn){[string]$dmn+$u}else{''});
function Run($a){switch($a[1]){'list'{return [DmTwin]::List()}'back'{return [DmTwin]::Back($a[2],$a[3])}'ink'{return [DmTwin]::Ink($a[2],[int]$a[3],[int]$a[4],$a[5])}'off'{[DmTwin]::Off();return ''}default{throw 'unknown'}}};
`+PSH_LOOP;
 let p=null,L=null,busy=false,next=0,fails=0,sent={},inked={},last=0;
 const want=()=>!SCR&&WinApp.on&&WinApp.perm=='granted'&&S.twin!='off'&&!(S.twin=='full'&&Screens.can());
 /* what the background looks like; a new one is sent only when this changes */
 const look=()=>{const u=Pics.now;return[u.length+u.slice(-40),Looks.wall(),isLight(),S.acc,S.dim].join()};
 const live=()=>{const c=document.querySelector('#widget .bigclock'),d=document.querySelector('#widget .date');return[c,S.twin!='bg'&&d].filter(e=>e&&e.getBoundingClientRect().width)};
 const face=()=>S.twin=='bg'?'':[bigClock(),T(),S.lang,innerWidth,innerHeight,document.documentElement.className,...['style','ckfont','cksize','ckw','ckc','cke','ckl','ckp','mode','acc'].map(k=>S[k]),...live().flatMap(e=>{const r=e.getBoundingClientRect();return[r.left|0,r.top|0,r.width|0]})].join();
 async function sync(){if(!want()){if(p&&!busy){const q=p;p=null;L=null;sent={};inked={};q.ask('off').catch(()=>{}).finally(()=>q.stop())}return}
  if(busy||Date.now()<next||Game.play)return;busy=true;
  try{if(!L){p||=Psh(BACK,{share:true,line,gone(){L=null;sent={};inked={}}});take(await p.ask('list',[],25000))}
   const a=look(),b=face();for(const s of L){if(!want())break;
    if(sent[s.id]!=a){const d=await back(s.w,s.h);if(await p.ask('back',[s.id,d],20000)=='1')sent[s.id]=a}
    if(inked[s.id]!=b){const o=b&&await ink(s.w,s.h);if(await p.ask('ink',o?[s.id,o.x,o.y,o.d]:[s.id,0,0,''],10000)=='1')inked[s.id]=b}}
   fails=0;next=0}catch(e){p?.stop();p=null;L=null;sent={};inked={};next=Date.now()+Math.min(6e5,1e4*2**fails++)}busy=false}
 const take=x=>L=x.split(';').filter(Boolean).map(id=>{const[,,w,h]=id.split(',').map(Number);return{id,w,h}});
 function line(x){if(x[0]!='M')return;take(x.slice(1));for(const o of[sent,inked])for(const k in o)if(!L.some(s=>s.id==k))delete o[k]}
 const b64=c=>c.toDataURL('image/png').split(',')[1];
 async function back(w,h){const c=await Skin.scene(w,h),d=c.toDataURL('image/jpeg',.95).split(',')[1];c.width=c.height=1;return d}
 /* ---- the clock and the date: the same letters at the same place, drawn by a canvas ---- */
 const part=s=>{const o=[];let d=0,a='';for(const c of s){if(c=='(')d++;if(c==')')d--;if(c==','&&!d){o.push(a.trim());a=''}else a+=c}if(a.trim())o.push(a.trim());return o};
 const grown=(s,k)=>s.replace(/(-?[\d.]+)px/g,(m,v)=>v*k+'px');
 function letters(e){const cs=getComputedStyle(e),R=e.getBoundingClientRect(),z=e.currentCSSZoom||1,m=/^matrix\(([^)]+)\)/.exec(cs.transform),old=e.style.cssText,out=[];
  const sy=m?+m[1].split(',')[3]:1,oy=parseFloat(cs.transformOrigin.split(' ')[1])*z||0,g=document.createRange(),w=document.createTreeWalker(e,4);
  e.style.transition='none';e.style.transform='none';const Q=e.getBoundingClientRect();
  for(let n;n=w.nextNode();){if(!n.data.trim())continue;const s=getComputedStyle(n.parentNode);if(s.display=='none')continue;const font=`${s.fontStyle} ${s.fontWeight} ${parseFloat(s.fontSize)*z}px ${s.fontFamily}`,lining=s.fontVariantNumeric,sp=(parseFloat(s.letterSpacing)||0)*z,
    put=(t,r)=>out.push({t,x:r.left,y:r.top,w:r.width,h:r.height,font,fam:s.fontFamily.split(',')[0].replace(/["']/g,'').trim(),sp,op:n.parentNode==e?1:+s.opacity,lining});
   let t=n.data;if(e.matches('.date')&&!out.length)t=t.replace(/^\s*\S/,x=>x.toLocaleUpperCase(locale()));
   if(/tabular/.test(lining))for(let i=0;i<t.length;i++){if(!t[i].trim())continue;g.setStart(n,i);g.setEnd(n,i+1);put(t[i],g.getBoundingClientRect())}else{g.selectNodeContents(n);put(t.trim(),g.getClientRects()[0]||Q)}}
  e.style.cssText=old;return{out,R:Q,sy,oy:Q.top+oy,z,color:cs.color,bg:cs.backgroundImage,clip:/text/.test(cs.webkitBackgroundClip||cs.backgroundClip),shadow:cs.textShadow,filter:cs.filter}}
 /* A canvas has no other forms of the numbers (all equally wide, or all equally tall), a picture of real text has. But such a picture knows only the fonts that are put inside it */
 const kept=new Map();async function fonts(l){const o=[];for(const s of document.styleSheets){let q;try{q=s.cssRules}catch(e){continue}for(const f of q){if(!(f instanceof CSSFontFaceRule))continue;const fam=f.style.getPropertyValue('font-family').replace(/["']/g,''),u=/url\(["']?([^"')]+)/.exec(f.style.getPropertyValue('src'))?.[1],ur=f.style.getPropertyValue('unicode-range');if(!u)continue;
   const has=c=>!ur||ur.split(',').some(v=>{const[a,b=a]=v.trim().slice(2).split('-').map(x=>parseInt(x,16));return c>=a&&c<=b});if(!l.some(v=>v.fam==fam&&[...v.t].some(c=>has(c.codePointAt(0)))))continue;
   const at=new URL(u,s.href||location.href).href;if(!kept.has(at))kept.set(at,fetch(at).then(r=>r.ok?r.blob():Promise.reject()).then(b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)})));
   o.push(`@font-face{font-family:"${fam}";font-weight:${f.style.getPropertyValue('font-weight')||400};src:url(${await kept.get(at)})}`)}}return o.join('')}
 async function drawn(x,l,X,Y,W,H,k){let css='';try{css=await fonts(l)}catch(e){}if(!css)return false;const d=document.createElement('div');d.innerHTML=l.map(v=>`<span style="position:absolute;white-space:pre;left:${v.x-X}px;top:${v.y-Y}px;width:${v.w}px;line-height:${v.h}px;height:${v.h}px;opacity:${v.op};letter-spacing:${v.sp}px;font-variant-numeric:${v.lining}"></span>`).join('');[...d.children].forEach((e,i)=>{e.style.font=l[i].font;e.style.lineHeight=l[i].h+'px';e.style.fontVariantNumeric=l[i].lining;e.textContent=l[i].t});
  const t=new XMLSerializer().serializeToString(d),u=`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(W*k)}" height="${Math.ceil(H*k)}" viewBox="0 0 ${W} ${H}"><style>${css}</style><foreignObject width="100%" height="100%">${t}</foreignObject></svg>`,i=new Image();
  i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(u);try{await i.decode()}catch(e){return false}x.drawImage(i,X,Y,W,H);return true}
 async function ink(w,h){const H=innerHeight,k=h/H;let l=live(),tmp=null;
  if(!l.length){tmp=document.createElement('div');tmp.style.cssText=`position:fixed;inset:0;display:grid;place-items:center;visibility:hidden;color:var(--dink)`;tmp.innerHTML=`<div class="bigclock">${bigClock()}</div>`;document.body.append(tmp);l=[tmp.firstChild]}
  let a;try{a=l.map(letters)}finally{tmp?.remove()}await document.fonts.ready;
  const box=a.map(q=>({l:q.R.left,r:q.R.right,t:q.oy+(q.R.top-q.oy)*q.sy,b:q.oy+(q.R.bottom-q.oy)*q.sy})),l0=Math.min(...box.map(b=>b.l)),r0=Math.max(...box.map(b=>b.r)),t0=Math.min(...box.map(b=>b.t)),b0=Math.max(...box.map(b=>b.b)),dk=document.documentElement.classList.contains('dk');
  const px=Math.max(40,(r0-l0)*.3),py=Math.max(40,(b0-t0)*.4),W=Math.ceil((r0-l0+2*px)*k),Y=Math.ceil((b0-t0+2*py)*k),c=new OffscreenCanvas(W,Y),g=c.getContext('2d');
  /* the soft dark ground that the clock has on the main screen too */
  if(dk){g.save();g.translate(W/2,Y/2);g.scale(W/2,Y/2);const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,'#0006');r.addColorStop(.6,'#0003');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()}
  for(const q of a){const o=new OffscreenCanvas(W,Y),x=o.getContext('2d');x.scale(k,k);x.translate(px-l0,py-t0);x.translate(0,q.oy);x.scale(1,q.sy);x.translate(0,-q.oy);let fill=q.color;
   if(q.clip&&/^linear-gradient/.test(q.bg)){const s=part(q.bg.slice(q.bg.indexOf('(')+1,q.bg.lastIndexOf(')'))).filter(v=>!/^(to |-?[\d.]+deg)/.test(v)),G=x.createLinearGradient(0,q.R.top,0,q.R.bottom);s.forEach((v,i)=>{const m=/^(.*?)\s+([\d.]+)%$/.exec(v);G.addColorStop(m?m[2]/100:i/Math.max(1,s.length-1),m?m[1]:v)});fill=G}
   x.fillStyle=fill;if(await drawn(x,q.out,Math.floor(q.R.left-20),Math.floor(q.R.top-20),Math.ceil(q.R.width+40),Math.ceil(q.R.height+40),k*q.sy)){x.globalCompositeOperation='source-in';x.fillRect(-9e3,-9e3,2e4,2e4);x.globalCompositeOperation='source-over'}
   else for(const v of q.out){x.font=v.font;x.letterSpacing=v.t.length>1?v.sp+'px':'0px';x.globalAlpha=v.op;const m=x.measureText(v.t),A=m.fontBoundingBoxAscent,D=m.fontBoundingBoxDescent;x.fillText(v.t,v.x+(v.t.length==1?(v.w-v.sp-m.width)/2:0),v.y+(v.h-A-D)/2+A)}
   if(q.filter!='none'){g.filter=grown(q.filter,k*q.z);g.drawImage(o,0,0);g.filter='none'}else{if(q.shadow!='none')for(const v of part(q.shadow).reverse()){const m=/^(.*?)\s*(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px$/.exec(v);if(!m)continue;g.filter=`drop-shadow(${m[2]*k*q.z}px ${m[3]*k*q.z}px ${m[4]*k*q.z/2}px ${m[1]})`;g.drawImage(o,0,0)}g.filter='none';g.drawImage(o,0,0)}}
  const u=document.createElement('canvas');u.width=W;u.height=Y;u.getContext('2d').drawImage(c,0,0);const d=b64(u);u.width=u.height=1;
  return{x:Math.round((l0+r0)/2/innerWidth*w-W/2),y:Math.round((t0-py)*k),w:W,h:Y,d}}
 setInterval(sync,1000);
 return{sync,back,ink,script:()=>PSH_BASE+BACK,get list(){return L},get on(){return!!L}}
})();
