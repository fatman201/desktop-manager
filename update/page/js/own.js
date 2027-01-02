'use strict';
/* =====================================================================
   Own: every program has its own sign (Windows app only).

   The real icon of a program is read from Windows and redrawn as a sign
   in layers, like the signs in js/icons.js: its shape stays, its colors
   become steps of see-through. So it can take the tile, the color and
   the glass of any theme. The hue of the tile comes from the icon and is
   moved toward the wallpaper by js/look.js, as with every other icon.

   A program whose icon can't be read keeps the sign or letter it had.
   Signs are kept in 'dm-own', so each icon is read only once.
   ===================================================================== */
const Own=(()=>{
 /* ---- from a picture to a sign ---- */
 const N=160,PAD=3,sq=v=>v*v,step=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
 const TONES=[[1],[.42,1],[.32,.64,1],[.27,.5,.74,1]];
 function pixels(img,W,H,crop){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';if(crop)g.drawImage(img,...crop);else g.drawImage(img,0,0,W,H);return g.getImageData(0,0,W,H).data}
 /* how far each point is from the outside, in points (up to 40) */
 function depth(on){const d=new Float32Array(N*N);for(let i=0;i<N*N;i++)d[i]=on[i]?40:0;const at=(x,y)=>x<0||y<0||x>=N||y>=N?0:d[y*N+x];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(d[i])d[i]=Math.min(d[i],at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+1.4,at(x+1,y-1)+1.4)}
  for(let y=N-1;y>=0;y--)for(let x=N-1;x>=0;x--){const i=y*N+x;if(d[i])d[i]=Math.min(d[i],at(x+1,y)+1,at(x,y+1)+1,at(x+1,y+1)+1.4,at(x-1,y+1)+1.4)}return d}
 /* a color that may change evenly across the picture: c = a + b*x + d*y, for each of the three channels */
 function plane(P,at){let w=at;for(let k=0;k<4;k++){let n=0,x=0,y=0,xx=0,yy=0,xy=0;const s=[0,0,0],sx=[0,0,0],sy=[0,0,0];
   for(const i of w){const X=i%N/N-.5,Y=(i/N|0)/N-.5;n++;x+=X;y+=Y;xx+=X*X;yy+=Y*Y;xy+=X*Y;for(let j=0;j<3;j++){const v=P[i*4+j];s[j]+=v;sx[j]+=v*X;sy[j]+=v*Y}}
   if(n<30)return null;xx+=n*.002;yy+=n*.002;const f=[0,1,2].map(j=>{const mx=x/n,my=y/n,a=xx/n-mx*mx,b=yy/n-my*my,c=xy/n-mx*my,p=sx[j]/n-mx*s[j]/n,q=sy[j]/n-my*s[j]/n,D=a*b-c*c,u=(p*b-q*c)/D,v=(q*a-p*c)/D;return[s[j]/n-u*mx-v*my,u,v]});
   const of=i=>f.map(([a,u,v])=>a+u*(i%N/N-.5)+v*((i/N|0)/N-.5)),far=i=>{const c=of(i);return Math.sqrt(sq(P[i*4]-c[0])+sq(P[i*4+1]-c[1])+sq(P[i*4+2]-c[2]))},in_=at.filter(i=>far(i)<34);
   if(k==3)return{of,far,share:in_.length/at.length};w=in_.length>at.length*.3?in_:at}}
 /* the few colors the picture is made of */
 function parts(P,at,W){const pick=at.filter((_,i)=>i%3==0),px=i=>[P[i*4],P[i*4+1],P[i*4+2]],d=(a,b)=>sq(a[0]-b[0])+sq(a[1]-b[1])+sq(a[2]-b[2]),near=(c,l)=>{let m=0;for(let j=1;j<l.length;j++)if(d(c,l[j])<d(c,l[m]))m=j;return m};
  let C=[px(pick[0])];for(let k=0;k<5;k++){let far=0,b=null;for(const i of pick){const c=px(i),q=Math.min(...C.map(x=>d(c,x)))*W[i];if(q>far){far=q;b=c}}if(far<2500)break;C.push(b)}
  for(let k=0;k<8;k++){const s=C.map(()=>[0,0,0,0]);for(const i of pick){const c=px(i),m=s[near(c,C)];for(let j=0;j<3;j++)m[j]+=c[j]*W[i];m[3]+=W[i]}
   C=C.map((c,j)=>s[j][3]?s[j].slice(0,3).map(v=>v/s[j][3]).concat(s[j][3]):null).filter(Boolean)}
  const all=C.reduce((a,c)=>a+c[3],0);C=C.filter(c=>c[3]>all*.025);
  for(;;){let b=[1e9];for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const q=d(C[i],C[j])*Math.min(1,Math.min(C[i][3],C[j][3])/all*6+.35);if(q<b[0])b=[q,i,j]}
   if(C.length<2||C.length<=4&&b[0]>1900)break;const[x,y]=[C[b[1]],C[b[2]]],n=x[3]+y[3];C=C.filter(c=>c!=x&&c!=y);C.push([0,1,2].map(j=>(x[j]*x[3]+y[j]*y[3])/n).concat(n))}
  return{C,of:i=>near(px(i),C)}}
 /* the outline of everything in F above t, as closed lines */
 function outline(F,W,H,t,k,ox,oy){const at=(x,y)=>x<0||y<0||x>=W||y>=H?0:F[y*W+x],next=new Map(),key=p=>p[0]*4096+p[1];
  /* points lie on the lines of the grid: [2x+1,2y] between (x,y) and (x+1,y) */
  const seg=(a,b)=>next.set(key(a),b);for(let y=-1;y<H;y++)for(let x=-1;x<W;x++){const m=(at(x,y)>t)|(at(x+1,y)>t)<<1|(at(x+1,y+1)>t)<<2|(at(x,y+1)>t)<<3;if(!m||m==15)continue;
   const T=[2*x+3,2*y+2],R=[2*x+4,2*y+3],B=[2*x+3,2*y+4],L=[2*x+2,2*y+3];
   switch(m){case 1:seg(T,L);break;case 2:seg(R,T);break;case 3:seg(R,L);break;case 4:seg(B,R);break;case 5:seg(T,L);seg(B,R);break;case 6:seg(B,T);break;case 7:seg(B,L);break;case 8:seg(L,B);break;case 9:seg(T,B);break;case 10:seg(R,T);seg(L,B);break;case 11:seg(R,B);break;case 12:seg(L,R);break;case 13:seg(T,R);break;case 14:seg(L,T)}}
  const real=([a,b])=>{const x=(a-2)/2,y=(b-2)/2,x0=Math.floor(x),y0=Math.floor(y),p=at(x0,y0),q=at(Math.ceil(x),Math.ceil(y)),f=Math.abs(q-p)<1e-6?.5:(t-p)/(q-p);return x!=x0?[x0+f,y]:[x,y0+f]};
  let d='';while(next.size){const[s,b]=next.entries().next().value;let l=[],p=b;next.delete(s);while(p){l.push(real(p));const n=next.get(key(p));next.delete(key(p));p=n}
   let A=0;for(let i=0;i<l.length;i++){const u=l[i],v=l[(i+1)%l.length];A+=u[0]*v[1]-v[0]*u[1]}if(Math.abs(A)/2<N*N*.0012)continue;
   /* fewer points: only those that change the shape by more than a third of a grid step */
   let far=0;for(let i=1;i<l.length;i++)if(Math.hypot(l[i][0]-l[0][0],l[i][1]-l[0][1])>Math.hypot(l[far][0]-l[0][0],l[far][1]-l[0][1]))far=i;const keep=new Set([0,far]);
   const cut=(a,b)=>{const p=l[a],q=l[b%l.length],n=Math.hypot(q[0]-p[0],q[1]-p[1])||1;let m=.36,j=-1;for(let i=a+1;i<b;i++){const v=Math.abs((q[0]-p[0])*(l[i][1]-p[1])-(q[1]-p[1])*(l[i][0]-p[0]))/n;if(v>m){m=v;j=i}}if(j>0){keep.add(j);cut(a,j);cut(j,b)}};cut(0,far);cut(far,l.length);
   const o=l.filter((_,i)=>keep.has(i)).map(([x,y])=>[(x*k+ox).toFixed(1),(y*k+oy).toFixed(1)]);if(o.length>2)d+='M'+o.map(p=>p.map(v=>+v).join(' ')).join('L')+'z'}
  return d}
 const soft=F=>{const o=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0,n=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j,w=(i?1:2)*(j?1:2);n+=w;if(X>=0&&Y>=0&&X<N&&Y<N)s+=F[Y*N+X]*w}o[y*N+x]=s/n}return o};
 /* what is left of an icon for this page: {k: kind of tile, h: its hue, s: its strength, p: [[density, outline]…]} */
 function make(img){const w0=Math.min(256,img.naturalWidth||img.width),h0=Math.min(256,img.naturalHeight||img.height),A=pixels(img,w0,h0);let x0=w0,y0=h0,x1=-1,y1=-1;
  for(let y=0;y<h0;y++)for(let x=0;x<w0;x++)if(A[(y*w0+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const bw=x1-x0+1,bh=y1-y0+1;if(bw<8||bh<8)return null;const f=(img.naturalWidth||img.width)/w0,k=(N-2*PAD)/Math.max(bw,bh),dw=bw*k,dh=bh*k;
  const P=pixels(img,N,N,[x0*f,y0*f,bw*f,bh*f,(N-dw)/2,(N-dh)/2,dw,dh]),on=new Uint8Array(N*N),a=new Float32Array(N*N);let n=0;for(let i=0;i<N*N;i++){a[i]=P[i*4+3]/255;if(a[i]>.5){on[i]=1;n++}}
  if(n<N*N*.03)return null;const D=depth(on),all=[],W=new Float32Array(N*N);for(let i=0;i<N*N;i++)if(on[i])all.push(i);
  /* a full tile with a sign on it? Then only the sign is needed: this page has tiles of its own */
  let base=null,F=a,at=all;if(n>dw*dh*.72&&Math.min(dw,dh)/Math.max(dw,dh)>.8){const ring=all.filter(i=>D[i]>3&&D[i]<11),p=plane(P,ring);
   if(p&&p.share>.72){const far=all.filter(i=>D[i]>3).map(p.far).sort((x,y)=>x-y),top=far[Math.floor(far.length*.985)],lo=Math.max(14,top*.2),hi=Math.max(34,top*.52),q=new Float32Array(N*N);let m=0;
    for(const i of all)if(D[i]>3){q[i]=step(lo,hi,p.far(i));if(q[i]>.5)m++}
    if(top>40&&m>n*(top>120?.02:.07)&&m<n*.8){base=p;F=q;at=all.filter(i=>q[i]>.5)}}}
  for(const i of at)W[i]=D[i]>2?1:.15;const look=hue(P,at,all,base,D),dark=look.k=='l'||look.k=='d',c=parts(P,at,W),mid=base?.of(N*N/2+N/2),L=c.C.map(q=>mid?Math.sqrt([0,1,2].reduce((s,j)=>s+sq(q[j]-mid[j]),0)):lum(q.slice(0,3))*(dark?-1:1)),order=L.map((_,i)=>i).sort((x,y)=>L[x]-L[y]),tone=TONES[order.length-1]||TONES[3],T=order.map((_,i)=>tone[order.indexOf(i)]??1);
  /* the density of the sign at every point, and the space it takes */
  let G=new Float32Array(N*N);for(let i=0;i<N*N;i++)if(F[i]>.02)G[i]=Math.min(1,F[i])*(F[i]>.5?T[c.of(i)]:0);
  for(let i=0;i<N*N;i++)if(F[i]>.02&&F[i]<=.5){let m=0;for(const j of[i-1,i+1,i-N,i+N,i-N-1,i-N+1,i+N-1,i+N+1])if(F[j]>.5)m=Math.max(m,T[c.of(j)]);G[i]=F[i]*m}
  /* two colors that meet at a sharp edge stay apart, even when they are equally bright */
  if(c.C.length>2){const Q=new Int8Array(N*N).fill(-1);for(let i=0;i<N*N;i++)if(F[i]>.5)Q[i]=c.of(i);
   const thick=(i,v,s)=>i>=0&&i+9*s<N*N&&[1,3,5,8].every(k=>Q[i+k*s]==v),tell=(i,s)=>{const j=i+3*s,p=Q[i],q=Q[j];return p>=0&&q>=0&&Math.abs(T[p]-T[q])<.3&&thick(j,q,s)&&thick(i-9*s,p,s)&&sq(P[i*4]-P[j*4])+sq(P[i*4+1]-P[j*4+1])+sq(P[i*4+2]-P[j*4+2])>9000};
   for(let y=9;y<N-12;y++)for(let x=9;x<N-12;x++){const i=y*N+x;for(const s of[1,N])if(tell(i,s))G[i+s]=G[i+2*s]=0}}
  G=soft(G);let X0=N,Y0=N,X1=-1,Y1=-1;for(let i=0;i<N*N;i++)if(G[i]>tone[0]/2){const x=i%N,y=i/N|0;X0=Math.min(X0,x);X1=Math.max(X1,x);Y0=Math.min(Y0,y);Y1=Math.max(Y1,y)}
  const gw=X1-X0+1,gh=Y1-Y0+1;if(gw<6||gh<6)return null;const z=Math.min(37/Math.max(gw,gh),(base?33.5:36)/Math.sqrt(gw*gh)),ox=24-(X0+X1)/2*z,oy=24-(Y0+Y1)/2*z,p=[];let was=0;
  for(const t of tone){const d=outline(G,N,N,(was+t)/2,z,ox,oy);if(d)p.push([+((t-was)/(1-was)).toFixed(3),d]);was=t}if(!p.length)return null;
  return{...look,p}}
 /* the color of the tile: the strongest hue of the icon, or a gray or dark one for icons without color */
 function hue(P,at,all,base,D){const B=Array.from({length:24},()=>[0,0,0,0]);let s=0,n=0,l=0;for(const i of all){if(D[i]<2)continue;const c=[P[i*4],P[i*4+1],P[i*4+2]],[H,S_,L]=hsl(c),q=S_/100*(1-Math.abs(L/50-1)*.8);n++;l+=L;if(q>.18){const b=B[Math.floor(H/15)%24];b[0]+=q;for(let j=0;j<3;j++)b[j+1]+=c[j]*q;s+=q}}
  const best=B.reduce((x,y,i)=>{const w=y[0]+.6*(B[(i+1)%24][0]+B[(i+23)%24][0]);return w>x[0]?[w,y]:x},[0,null])[1],m=base&&hsl(base.of(N*N/2+N/2).map(v=>clamp(v,0,255)));l/=n||1;
  if(!best||s<n*.045)return m?m[2]<32?{k:'k',h:null,s:12}:m[2]>72?{k:'l',h:null,s:10}:{k:'w',h:null,s:14}:l>70?{k:'l',h:null,s:10}:l<42?{k:'k',h:null,s:12}:{k:'w',h:null,s:14};
  const[H,Q]=hsl([best[1],best[2],best[3]].map(v=>v/best[0])),h=Math.round(H),S_=Math.round(clamp(Q,46,86));
  /* light and dark tiles stay light and dark, bright yellows get a dark sign */
  if(m&&m[1]*(1-Math.abs(m[2]/50-1))<16)return m[2]>70?{k:'l',h,s:S_}:m[2]<34?{k:'k',h,s:Math.min(S_,50)}:{k:'w',h,s:S_};
  return h>38&&h<72?{k:'d',h,s:S_}:{k:'w',h,s:S_}}

 /* ---- reading the icon from Windows ---- */
 const IC=String.raw`Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition ('using System;using System.IO;using System.Drawing;using System.Drawing.Imaging;using System.Runtime.InteropServices;
[StructLayout(LayoutKind.Sequential)] public struct DmSz{public int W,H;}
[ComImport,Guid(~bcc18b79-ba16-442f-80c4-8a59c30c463b~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface IDmPic{[PreserveSig] int GetImage(DmSz s,int f,out IntPtr h);}
public static class DmIc{[DllImport(~shell32.dll~,CharSet=CharSet.Unicode)] static extern int SHCreateItemFromParsingName(string p,IntPtr c,ref Guid i,[MarshalAs(UnmanagedType.Interface)] out IDmPic o);
[DllImport(~gdi32.dll~)] static extern bool DeleteObject(IntPtr h);[DllImport(~gdi32.dll~)] static extern int GetObject(IntPtr h,int n,int[] b);
[DllImport(~gdi32.dll~)] static extern int GetDIBits(IntPtr d,IntPtr h,uint a,uint n,byte[] b,int[] i,uint u);
[DllImport(~user32.dll~)] static extern IntPtr GetDC(IntPtr w);[DllImport(~user32.dll~)] static extern int ReleaseDC(IntPtr w,IntPtr d);
public static string Get(string p){Guid g=typeof(IDmPic).GUID;IDmPic o;if(SHCreateItemFromParsingName(p,IntPtr.Zero,ref g,out o)!=0||o==null)return ~~;IntPtr h=IntPtr.Zero;
try{DmSz s;s.W=256;s.H=256;if(o.GetImage(s,4,out h)!=0||h==IntPtr.Zero)return ~~;int[] b=new int[8];if(GetObject(h,32,b)==0)return ~~;int w=b[1],q=Math.Abs(b[2]);if(w<8||q<8||w>1024||q>1024)return ~~;
byte[] d=new byte[w*q*4];int[] i=new int[]{40,w,-q,2097153,0,0,0,0,0,0,0,0,0};IntPtr c=GetDC(IntPtr.Zero);int n=GetDIBits(c,h,0,(uint)q,d,i,0);ReleaseDC(IntPtr.Zero,c);if(n==0)return ~~;
bool a=false;for(int k=3;k<d.Length;k+=4)if(d[k]!=0){a=true;break;}if(!a)for(int k=3;k<d.Length;k+=4)d[k]=255;
using(Bitmap m=new Bitmap(w,q,PixelFormat.Format32bppPArgb)){BitmapData t=m.LockBits(new Rectangle(0,0,w,q),ImageLockMode.WriteOnly,m.PixelFormat);Marshal.Copy(d,0,t.Scan0,d.Length);m.UnlockBits(t);using(MemoryStream z=new MemoryStream()){m.Save(z,ImageFormat.Png);return Convert.ToBase64String(z.ToArray());}}}
finally{if(h!=IntPtr.Zero)DeleteObject(h);Marshal.ReleaseComObject(o);}}}' -replace '~',[string][char]34);
$apps=$null;
function Cmd($k){try{$q=[Microsoft.Win32.Registry]::ClassesRoot.OpenSubKey($k);if($q){$m=[regex]::Match([string]$q.GetValue(''),'^\s*(?:\x22([^\x22]+?\.exe)\x22|(\S+?\.exe))','IgnoreCase');$q.Close();if($m.Success){return ($m.Groups[1].Value+$m.Groups[2].Value)}}}catch{};''};
function Ways($a){if($a[2]){[Environment]::ExpandEnvironmentVariables($a[2])};
if($a[3]){foreach($q in @(Get-Process -Name $a[3] -ErrorAction SilentlyContinue)){$p='';try{$p=[string]$q.Path}catch{};if($p){$p;break}};
foreach($h in @([Microsoft.Win32.Registry]::CurrentUser,[Microsoft.Win32.Registry]::LocalMachine)){try{$q=$h.OpenSubKey('Software\Microsoft\Windows\CurrentVersion\App Paths\'+$a[3]+'.exe');if($q){$p=([string]$q.GetValue('')).Trim([char]34);$q.Close();if($p){$p}}}catch{}}};
if($a[4]){if($null -eq $script:apps){$script:apps=@();try{$script:apps=@(Get-StartApps)}catch{}};foreach($n in $a[4].Split('|')){foreach($q in $script:apps){if($q.Name -eq $n){'shell:AppsFolder\'+$q.AppID;break}}}};
if($a[5] -match '^[a-z][a-z0-9+.-]+$'){Cmd ($a[5]+'\shell\open\command')}};
function Run($a){if($a[1] -ne 'icon'){throw 'unknown'};foreach($p in @(Ways $a)){if($p -match '^shell:AppsFolder\\' -or ($p -match '^[a-z]:\\' -and [IO.File]::Exists($p))){try{$r=[DmIc]::Get($p);if($r){return $r}}catch{}}};return ''};`;

 /* ---- the signs, and the programs still waiting for theirs ---- */
 const MAX=160,WAY=1;let db=parse(get('dm-own'));if(db?.v!=WAY||typeof db.l!='object')db={v:WAY,l:{}};
 const wait=new Map(),kinds=new Set(['w','l','d','k']),good=e=>e&&Array.isArray(e.p)&&e.p.length&&e.p.every(([o,d])=>+o>0&&+o<=1&&/^[ML\d. z-]+$/.test(d));let h=null,busy=false,late=0;
 for(const[k,e]of Object.entries(db.l))if(e.p?(!good(e)||!kinds.has(e.k)):Date.now()-e.at>2592e5)delete db.l[k];   /* an icon that could not be read is tried again after three days */
 const id=k=>{let h=2166136261;for(const c of k)h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return'o'+h.toString(36)};
 const dye=(k,e)=>{const n=id(k);if(!HUES[n]){HUES[n]=[e.h,e.k,e.s];dyeOne(n)}return n},soon=()=>{clearTimeout(late);late=setTimeout(()=>calm(refresh),150)};
 function keep(){const l=Object.entries(db.l);if(l.length>MAX)l.sort((a,b)=>b[1].at-a[1].at).slice(MAX).forEach(([k])=>delete db.l[k]);put('dm-own',JSON.stringify(db))}
 const svg=e=>`<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><g class="gf" fill-rule="evenodd">${e.p.map(([o,d])=>`<path d="${d}" opacity="${o}"/>`).join('')}</g></svg>`;
 /* the sign of a program: [name of its colors, picture], or nothing yet. from: its file, or e:name of its process */
 function sign(name,from=''){const file=from.startsWith('f:');if(!S.own||!name&&!file)return null;const k=file?from.toLowerCase():fold(name),e=db.l[k];if(e)return e.p?[dye(k,e),svg(e),e.k]:null;if(!wait.has(k)){wait.set(k,{name,from});go()}return null}
 const real=()=>WinApp.on&&WinApp.perm=='granted',demo=()=>typeof OWN_DEMO=='object'&&!WinApp.on;
 const load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
 async function read(k,{name,from}){if(demo())return OWN_DEMO[k]||'';if(k.startsWith('f:'))return ask(from.slice(2),'','','');const a=S.apps.find(a=>fold(a.n)==k)||{n:name},x=from.startsWith('e:')?a.x||'':from||a.x||'',e=from.startsWith('e:')?from.slice(2):WinApp.exeOf(a);
  return ask(WinApp.cleanFile(x),/^[\p{L}\p{N}_ .+()-]+$/u.test(e)?e:'',[name,...WinApp.names(a)].join('|'),(a.l||'').split(':')[0])}
 async function ask(...l){h||=Psh(IC+PSH_LOOP,{idle:30000,share:true});const r=await h.ask('icon',l,20000);return r&&'data:image/png;base64,'+r}
 let bad=0;async function go(){if(busy||!wait.size||bad>2)return;busy=true;try{while(wait.size){if(!demo()&&(!real()||Game.on||S.locked))break;const[k,o]=wait.entries().next().value;let e=null;
    try{const u=await read(k,o);if(u)e=make(await load(u))}catch(x){if(x.code=='perm'||x.code=='ended'){bad++;h=null;break}}
    wait.delete(k);db.l[k]=e?{...e,at:Date.now()}:{at:Date.now()};if(e)soon();await new Promise(r=>setTimeout(r,20))}}finally{busy=false;keep()}}
 setInterval(go,4000);
 /* signs that a window on another screen has read already */
 window.addEventListener('storage',e=>{if(e.key!='dm-own')return;const o=parse(e.newValue);let n=0;if(o?.v==WAY&&o.l)for(const[k,x]of Object.entries(o.l))if(!db.l[k]?.p&&good(x)&&kinds.has(x.k)){db.l[k]=x;wait.delete(k);n++}if(n)soon()});
 return{sign,make,svg,again(){db={v:WAY,l:{}};put('dm-own',null)},get db(){return db.l}}})();
