'use strict';
/* =====================================================================
   SPACE: what takes up the disk, and tidying up the Downloads folder.

   Storage     goes through one drive once and shows the largest folders and
               files. Nothing is changed by looking. Deleting asks first and
               always means the Recycle Bin (js/pc.js does it). Windows, the
               installed programs and their data can't be deleted here.
   Downloads   moves the files that lie loose in Downloads into folders by
               kind, inside Downloads. What was moved is written down, so it
               can be put back later too. Nothing is overwritten.

   Real in the Windows app; a browser shows samples and says so.
   S.tidyno: kinds the user doesn't want moved.  dm-tidy: what was moved.
   ===================================================================== */
Object.assign(I,{tidy:'M4 6h6l2 2.500h8V19H4zM8.500 14l2.500 2.500 4.500-5'});
const Space=(()=>{
 const K=PC.kit,demo=()=>!WinApp.on,win_=()=>S.wins.find(w=>w.app=='space'),redraw=()=>calm(()=>{const w=win_();if(w)drawBody(w)}),low=s=>s.toLowerCase(),num=n=>Number(n).toLocaleString(locale());

 /* ================= going through a drive ================= */
 /* C# because PowerShell itself would need many minutes. Four threads of low priority read the folders; links to
    other folders are not followed, and files that are only in the cloud count as nothing. ~ stands for a double quote. */
 const SCAN=String.raw`Add-Type -TypeDefinition ('using System;using System.Collections.Generic;using System.IO;using System.Runtime.InteropServices;using System.Text;using System.Threading;
public class DmDir{public string N;public DmDir P;public List<DmDir> K;public long Z,F;public bool No;}
public class DmBig{public string P;public long Z,T;}
public class DmJob{public DmDir Root;public Stack<DmDir> Q=new Stack<DmDir>();public int Busy,Live;public volatile bool Stop;public long N,B;public volatile string Cur;public List<DmBig> Top=new List<DmBig>();public long Min=1000000;}
public static class DmSpace{
[StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] struct FD{public uint A,c1,c2,a1,a2,w1,w2,sh,sl,r0,r1;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=260)] public string N;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=14)] public string S;}
[DllImport(~kernel32.dll~,CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr FindFirstFileExW(string p,int l,out FD d,int o,IntPtr f,uint x);
[DllImport(~kernel32.dll~,CharSet=CharSet.Unicode)] static extern bool FindNextFileW(IntPtr h,out FD d);
[DllImport(~kernel32.dll~)] static extern bool FindClose(IntPtr h);
[DllImport(~kernel32.dll~,CharSet=CharSet.Unicode)] static extern uint GetCompressedFileSizeW(string p,out uint h);
static DmJob J;static readonly char U=(char)31,V=(char)30;
static string Full(DmDir n){if(n.P==null)return n.N;return Sub(Full(n.P),n.N);}
static string Sub(string d,string n){return d.EndsWith(~\\~)?d+n:d+~\\~+n;}
static bool Link(ref FD d){return (d.A&0x400)!=0&&(d.r0&0x20000000)!=0;}
static long Size(ref FD d,string dir){if((d.A&0x441000)!=0||Link(ref d))return 0;long z=((long)d.sh<<32)|d.sl;if((d.A&0xA00)!=0){uint h;uint l=GetCompressedFileSizeW(~\\\\?\\~+Sub(dir,d.N),out h);if(l!=0xFFFFFFFF||h==0){long c=((long)h<<32)|l;if(c<z)z=c;}}return z;}
static long Ms(ref FD d){return (((long)d.w2<<32)|d.w1)/10000-11644473600000;}
delegate void On(ref FD d);
static bool Each(string dir,On f){FD d;IntPtr h=FindFirstFileExW(~\\\\?\\~+Sub(dir,~*~),1,out d,0,IntPtr.Zero,2);if(h==new IntPtr(-1)){int e=Marshal.GetLastWin32Error();return e==2||e==18;}
try{do{if(d.N!=~.~&&d.N!=~..~)f(ref d);}while(FindNextFileW(h,out d));}finally{FindClose(h);}return true;}
static void Read(DmJob j,DmDir n){string dir=Full(n);j.Cur=dir;long z=0,c=0;List<DmDir> k=null;
bool ok=Each(dir,delegate(ref FD d){if((d.A&16)!=0){if(Link(ref d))return;DmDir x=new DmDir();x.N=d.N;x.P=n;if(k==null)k=new List<DmDir>();k.Add(x);return;}
long s=Size(ref d,dir);z+=s;c++;if(s>Interlocked.Read(ref j.Min)){DmBig b=new DmBig();b.P=Sub(dir,d.N);b.Z=s;b.T=Ms(ref d);lock(j.Top){j.Top.Add(b);if(j.Top.Count>=600)Trim(j);}}});
n.No=!ok;n.K=k;Interlocked.Add(ref j.N,c);Interlocked.Add(ref j.B,z);for(DmDir p=n;p!=null;p=p.P){Interlocked.Add(ref p.Z,z);Interlocked.Add(ref p.F,c);}
if(k!=null)lock(j.Q){foreach(DmDir x in k)j.Q.Push(x);Monitor.PulseAll(j.Q);}}
static void Trim(DmJob j){j.Top.Sort(delegate(DmBig a,DmBig b){return b.Z.CompareTo(a.Z);});if(j.Top.Count>300){j.Top.RemoveRange(300,j.Top.Count-300);Interlocked.Exchange(ref j.Min,j.Top[299].Z);}}
static void Work(object o){DmJob j=(DmJob)o;try{while(true){DmDir n;lock(j.Q){while(j.Q.Count==0&&j.Busy>0&&!j.Stop)Monitor.Wait(j.Q,500);if(j.Stop||j.Q.Count==0){Monitor.PulseAll(j.Q);return;}n=j.Q.Pop();j.Busy++;}
try{Read(j,n);}catch{n.No=true;}finally{lock(j.Q){j.Busy--;Monitor.PulseAll(j.Q);}}}}finally{Interlocked.Decrement(ref j.Live);}}
public static void Start(string p){Halt();DmJob j=new DmJob();j.Root=new DmDir();j.Root.N=p;j.Q.Push(j.Root);j.Cur=p;j.Live=4;J=j;for(int i=0;i<4;i++){Thread t=new Thread(Work);t.IsBackground=true;t.Priority=ThreadPriority.BelowNormal;t.Start(j);}}
public static void Halt(){if(J!=null)J.Stop=true;J=null;}
static DmJob Job(){if(J==null)throw new Exception(~noscan~);return J;}
public static string How(){DmJob j=Job();return (Thread.VolatileRead(ref j.Live)==0?~1~:~0~)+U+Interlocked.Read(ref j.N)+U+Interlocked.Read(ref j.B)+U+j.Cur;}
static DmDir At(string p){DmDir n=Job().Root;string r=n.N.TrimEnd((char)92);if(!(p.TrimEnd((char)92)+~\\~).StartsWith(r+~\\~,StringComparison.OrdinalIgnoreCase))throw new Exception(~noscan~);
foreach(string s in p.Substring(r.Length).Split(new char[]{(char)92},StringSplitOptions.RemoveEmptyEntries)){DmDir f=null;if(n.K!=null)foreach(DmDir x in n.K)if(string.Equals(x.N,s,StringComparison.OrdinalIgnoreCase)){f=x;break;}if(f==null)throw new DirectoryNotFoundException();n=f;}return n;}
public static string List(string p,int max){DmDir n=At(p);string dir=Full(n);List<KeyValuePair<long,string>> l=new List<KeyValuePair<long,string>>();
if(n.K!=null)foreach(DmDir x in n.K)l.Add(new KeyValuePair<long,string>(x.Z,~d~+U+x.N+U+x.Z+U+x.F+U+(x.No?~1~:~0~)));
Each(dir,delegate(ref FD d){if((d.A&16)!=0)return;long s=Size(ref d,dir);l.Add(new KeyValuePair<long,string>(s,~f~+U+d.N+U+s+U+Ms(ref d)+U+~0~));});
l.Sort(delegate(KeyValuePair<long,string> a,KeyValuePair<long,string> b){return b.Key.CompareTo(a.Key);});
StringBuilder o=new StringBuilder();o.Append(n.Z).Append(U).Append(n.F).Append(U).Append(n.No?~1~:~0~);long rest=0;for(int i=0;i<l.Count;i++){if(i<max)o.Append(V).Append(l[i].Value);else rest+=l[i].Key;}
if(l.Count>max)o.Append(V).Append(~r~).Append(U).Append(l.Count-max).Append(U).Append(rest);return o.ToString();}
public static string Largest(int max){DmJob j=Job();StringBuilder o=new StringBuilder();lock(j.Top){Trim(j);for(int i=0;i<j.Top.Count&&i<max;i++){DmBig b=j.Top[i];if(i>0)o.Append(V);o.Append(b.P).Append(U).Append(b.Z).Append(U).Append(b.T);}}return o.ToString();}
public static void Gone(string p,long size){if(File.Exists(p)||Directory.Exists(p))return;DmJob j=Job();int c=p.LastIndexOf((char)92);DmDir u=At(c<3?p.Substring(0,c+1):p.Substring(0,c));string n=p.Substring(c+1);long f=1;if(u.K!=null)for(int i=0;i<u.K.Count;i++)if(string.Equals(u.K[i].N,n,StringComparison.OrdinalIgnoreCase)){size=u.K[i].Z;f=u.K[i].F;u.K.RemoveAt(i);break;}
for(;u!=null;u=u.P){u.Z-=size;u.F-=f;}lock(j.Top)j.Top.RemoveAll(delegate(DmBig b){return (b.P+~\\~).StartsWith(p+~\\~,StringComparison.OrdinalIgnoreCase);});}}' -replace '~',[string][char]34);
function Run($a){switch($a[1]){
'scan'{if($a[2] -notmatch '^[A-Za-z]:\\'){throw 'missing'};if(-not [IO.Directory]::Exists($a[2])){throw 'missing'};[DmSpace]::Start($a[2]);return ''}
'how'{return [DmSpace]::How()}
'stop'{[DmSpace]::Halt();return ''}
'dir'{return [DmSpace]::List($a[2],200)}
'top'{return [DmSpace]::Largest(100)}
'gone'{[DmSpace]::Gone($a[2],[int64]$a[3]);return ''}
default{throw 'unknown'}}};`;
 const rows=s=>s.split('\x1e').filter(Boolean).map(r=>r.split('\x1f'));
 const real=()=>{const p=Psh(SCAN+PSH_LOOP,{idle:18e4});return{
  scan:d=>p.ask('scan',[d],60000),how:async()=>{const[done,n,z,cur]=(await p.ask('how')).split('\x1f');return{done:done=='1',n:+n,z:+z,cur}},stop:()=>p.stop(),
  dir:async d=>{const[[z,n,no],...l]=rows(await p.ask('dir',[d],60000)),r=l.find(x=>x[0]=='r');return{z:+z,n:+n,no:no=='1',more:r?{n:+r[1],z:+r[2]}:null,l:l.filter(x=>x[0]!='r').map(([k,n,z,x,no])=>({n,p:K.join(d,n),dir:k=='d',z:+z,no:no=='1',...(k=='d'?{f:+x}:{at:+x})}))}},
  top:async()=>rows(await p.ask('top')).map(([x,z,at])=>({p:x,n:K.base(x),dir:false,z:+z,at:+at})),
  gone:(x,z)=>p.ask('gone',[x,Math.round(z)]),bin:x=>K.back().bin([x])}};
 /* a made-up drive for the browser */
 const sample=()=>{const L=(a,b)=>S.lang=='hu'?a:b,G=1e9,F=(n,g,at=40)=>({n,z:g*G,at:Date.now()-at*864e5}),D=(n,...k)=>({n,dir:true,k});
  const T_={'C:\\':D('C:\\',D('Windows',D('WinSxS',F('x',9.4)),D('System32',F('x',6.8)),D('Installer',F('x',2.6)),D('SoftwareDistribution',F('x',1.9)),F('explorer.exe',.005)),
    D('Program Files (x86)',D('Steam',D('steamapps',D('common',D('Cyberpunk 2077',F('basegame_4_gamedata.archive',14.2,120),F('audio_2_soundbanks.archive',9.8,120),F('x',45)),D('Counter-Strike 2',F('pak01_000.vpk',8,30),F('x',27)),D('Red Dead Redemption 2',F('x',62)))))),D('Program Files',D('Adobe',F('x',5.2)),D('Google',F('x',1.1)),D('NVIDIA Corporation',F('x',2.3))),
    D('Users',D('Norbi',D('Videos',F(L('születésnap.mp4','birthday.mp4'),12.4,33),D(L('Felvételek','Recordings'),F('2026-10-04 21-18-52.mp4',18.6,85),F('2026-11-12 20-03-10.mp4',9.7,46))),D('Downloads',F('film.mkv',7.9,200),F('ubuntu-24.04.iso',5.7,240),F(L('képek.zip','pictures.zip'),1.4,6),F('x',.6)),D('Pictures',D(L('Nyaralás','Holiday'),F('x',6.2)),F('x',1.8)),D('AppData',D('Local',D('Google',F('x',4.4)),D('Discord',F('x',1.2)),D('Temp',F('x',3.1))),D('Roaming',F('x',2.7))),D('Documents',F('x',.9)),D('Desktop',F('x',.2))),D('Public',F('x',.02))),
    D('ProgramData',F('x',3.8)),D('$Recycle.Bin',F('x',2.2)),F('hiberfil.sys',6.8,1),F('pagefile.sys',16,1)),'D:\\':D('D:\\',D(L('Játékok','Games'),F('x',212)),D(L('Mentések','Backups'),F(L('telefon-mentés.zip','phone-backup.zip'),38,70),F('x',61)),F(L('film.mkv','movie.mkv'),1.6,50))};
  const sum=d=>d.dir?d.k.reduce((a,x)=>a+sum(x),0):d.z,cnt=d=>d.dir?d.k.reduce((a,x)=>a+cnt(x),0):d.n=='x'?Math.max(1,Math.round(d.z/4e6)):1;let root=null,t0=0;
  const at=p=>{let d=T_[root];for(const s of p.slice(3).split('\\').filter(Boolean)){d=d.k.find(x=>x.n==s);if(!d)throw Object.assign(new Error('missing'),{code:'missing'})}return d},all=(d,p,o=[])=>{for(const x of d.k){const q=K.join(p,x.n);x.dir?all(x,q,o):x.n!='x'&&o.push({p:q,n:x.n,dir:false,z:x.z,at:x.at})}return o};
  return{scan:async d=>{root=d;t0=Date.now()},how:async()=>{const k=Math.min(1,(Date.now()-t0)/2600),d=T_[root];return{done:k==1,n:Math.round(cnt(d)*k),z:sum(d)*k,cur:K.join(root,d.k[Math.min(d.k.length-1,Math.floor(k*d.k.length))].n)}},stop(){},
   dir:async p=>{const d=at(p),x=d.k.find(x=>!x.dir&&x.n=='x');return{z:sum(d),n:cnt(d),no:false,more:x?{n:cnt(x),z:x.z}:null,l:d.k.filter(y=>y!=x).map(y=>({n:y.n,p:K.join(p,y.n),dir:!!y.dir,z:sum(y),...(y.dir?{f:cnt(y)}:{at:y.at})})).sort((a,b)=>b.z-a.z)}},
   top:async()=>all(T_[root],root).sort((a,b)=>b.z-a.z),gone:async p=>{const u=at(K.up(p));u.k=u.k.filter(x=>x.n!=K.base(p))},bin:async()=>({n:1,bad:[]})}};
 let B=null,was=null;const back=()=>{if(!B||was!=demo()){was=demo();B=was?sample():real();st=blank()}return B};
 /* s: '' nothing read yet, load, scan, ok, err   d: the open folder   top: the largest files   busy: being deleted */
 const blank=()=>({s:'',root:'',how:null,p:'',d:null,top:null,v:'dir',e:'',busy:new Set(),run:0,used:0,drives:null});let st=blank();
 const code=e=>e?.code||e?.message||'';
 async function drives(){if(st.dl)return;st.dl=true;try{const b=await K.places();st.drives=b.drives.filter(d=>d.size&&/^(Fixed|Removable)$/.test(d.t));st.home=b.known;if(st.s=='err')st.s=''}catch(e){st.drives=[];st.s='err';st.e=K.why(e)}st.dl=false;redraw()}
 async function scan(root){const b=back(),me=++st.run,over=()=>me!=st.run;Object.assign(st,{s:'scan',root,p:root,how:null,d:null,top:null,v:'dir',e:'',at:Date.now()});redraw();
  try{await b.scan(root);let fails=0;while(!over()){let h;try{h=await b.how();fails=0}catch(e){if(++fails>3||code(e)!='slow')throw e;continue}if(over())return;st.how=h;progress();if(h.done)break;await new Promise(r=>setTimeout(r,350))}
   if(over())return;const[d,top,pl]=await Promise.all([b.dir(root),b.top(),K.places().catch(()=>null)]);if(over())return;if(!demo())put('dm-szn',JSON.stringify({...files_(),[root]:d.n}));if(pl)st.drives=pl.drives.filter(d=>d.size&&/^(Fixed|Removable)$/.test(d.t));const v=st.drives?.find(d=>K.same(d.p,root));Object.assign(st,{s:'ok',d,top,took:Date.now()-st.at,used:v?v.size-v.free:0})}
  catch(e){if(over())return;st.s='err';st.e=K.why(e)}redraw()}
 const files_=()=>{const o=parse(get('dm-szn'));return o&&typeof o=='object'?o:{}};
 function progress(){const e=els.get(win_()?.id)?.querySelector('[data-szh]');if(!e||!st.how)return;const h=st.how,v=st.drives?.find(d=>K.same(d.p,st.root)),was=files_()[st.root],
  /* a few huge files or very many tiny ones would make either number stand still or jump, so both count; how many files there are is known from the last time */
  k=Math.min(99,Math.floor(((v?Math.min(1,h.z/Math.max(1,v.size-v.free)):0)+(was?Math.min(1,h.n/was):1-Math.exp(-h.n/3e5)))*50));
  e.querySelector('i i').style.width=k+'%';e.querySelector('b').textContent=k+'%';e.querySelector('[data-szn]').textContent=t('{n} files, {z}',{n:num(h.n),z:K.size(h.z)});e.querySelector('[data-szc]').textContent=h.cur}
 async function open(p){const me=st.run;try{const d=await back().dir(p);if(me!=st.run)return;st.d=d;st.p=p;st.v='dir';const w=win_();redraw();if(w)calm(()=>{const e=els.get(w.id)?.querySelector('.szl');if(e)e.scrollTop=0})}catch(e){lost(e)}}
 /* the helper ends after ten quiet minutes, and the numbers with it */
 function lost(e){if(/^(noscan|ended)$/.test(code(e))){st.run++;st.s='';st.d=st.top=null;redraw();say(t('The numbers are no longer kept. Start it again.'))}else say(K.why(e))}

 /* what a place is, and whether it may be deleted here */
 const KNOW=[[/^.:\\pagefile\.sys$/,'Extra memory for Windows','win'],[/^.:\\swapfile\.sys$/,'Extra memory for Windows','win'],[/^.:\\hiberfil\.sys$/,'For hibernation and fast start','win'],[/^.:\\windows$/,'Windows itself','win'],[/^.:\\windows\.old(\\|$)/,'The earlier Windows','win'],[/^.:\\windows\\/,'','win'],[/^.:\\\$recycle\.bin$/,'What was deleted earlier','bin'],[/^.:\\(system volume information|recovery|boot|efi|\$[^\\]*|documents and settings|msocache|perflogs|config\.msi)(\\|$)/,'Part of Windows','win'],[/^.:\\(bootmgr|bootnxt|bootsect\.bak|dumpstack\.log.*)$/,'Part of Windows','win'],
  [/^.:\\program files( \(x86\))?$/,'Installed programs and games','prog'],[/^.:\\program files( \(x86\))?\\/,'','prog'],[/^.:\\programdata$/,'Data of programs','data'],[/^.:\\programdata\\/,'','data'],[/^.:\\users$/,'Own files of everyone who uses this computer','own'],[/^.:\\users\\[^\\]+$/,'','own'],[/^.:\\users\\[^\\]+\\appdata$/,'Data of programs','data'],[/^.:\\users\\[^\\]+\\appdata\\/,'','data'],[/^.:\\users\\[^\\]+\\ntuser\./,'Part of Windows','win'],[/\\windowsapps(\\|$)|^.:\\xboxgames(\\|$)|\\steamapps(\\|$)/,'Installed programs and games','prog']];
 const about=p=>{const k=KNOW.find(x=>x[0].test(low(p)));if(k)return{n:k[1],w:k[2]};return Object.values(st.home||{}).some(h=>K.same(h,p))?{n:'',w:'own'}:null};
 const NO={win:'Windows needs this, so it can’t be deleted here.',prog:'Remove programs and games in Windows or in their own launcher, not by deleting files.',data:'Programs keep their settings here, so it can’t be deleted here.',own:'Windows needs this folder. Open it and choose from what is inside.',bin:'Empty the Windows Recycle Bin to get this space back.'};
 const label=p=>/^.:\\\$recycle\.bin$/i.test(p)?t('Windows Recycle Bin'):Object.entries(st.home||{}).some(([k,h])=>k!='home'&&K.same(h,p))?PC.name('pc:'+p):K.base(p);
 function del(f){const pct=f.z?` (${K.size(f.z)})`:'';ask({title:t('Move to the Windows Recycle Bin?'),note:f.p+pct+'. '+t('You can restore it from there. The space becomes free when you empty the bin.'),ok:t('Delete'),safe:1,save:()=>{form.after=()=>gone(f);return null}})}
 async function gone(f){st.busy.add(f.p);redraw();const me=st.run,b=back();try{const r=await K.work(()=>b.bin(f.p));if(r.bad.length)throw r.bad[0];await b.gone(f.p,f.z).catch(()=>{});if(me==st.run){st.top=await b.top();let p=st.p;st.d=await b.dir(p)}K.reload();
   toast(f.n+' ('+K.size(f.z)+')',{title:t('Moved to the Recycle Bin'),kind:'szdel',ms:9000,acts:demo()?[]:[{n:t('Open the Recycle Bin'),f:()=>openKey('sys:bin')}]})}
  catch(e){if(/^(noscan|ended)$/.test(code(e)))lost(e);else say(f.n+': '+K.why(e))}st.busy.delete(f.p);redraw()}
 function items(p){const f=[...(st.d?.l||[]),...(st.top||[])].find(x=>x.p==p);if(!f)return[];const k=about(p),bin=k?.w=='bin';
  return[...(bin?[]:[f.dir?{n:t('Open'),i:'folder',f:()=>open(p)}:null,{n:t(f.dir?'Open in Files':'Show in its folder'),i:'folder',dis:demo(),f:()=>K.goto(f.dir?p:K.up(p))}]),...(k?.w=='prog'?[{n:t('Installed programs'),i:'gear',dis:demo(),f:()=>openKey('sys:progs')}]:[]),...(bin?[{n:t('Open the Recycle Bin'),i:'folder',dis:demo(),f:()=>openKey('sys:bin')},{n:t('Empty the Windows Recycle Bin'),i:'trash',dis:demo(),f:()=>Bin.empty()}]:[]),{n:t('Copy path'),i:'copy',f:()=>copy(p)},'-',...(k?[{n:t(NO[k.w]),i:'lock',dis:true}]:[{n:t('Move to the Recycle Bin'),i:'trash',dis:st.busy.has(p),f:()=>del(f)}])].filter(Boolean)}

 /* ---- what it shows ---- */
 const row=(f,max,all)=>{const k=about(f.p),y=K.type(f),bin=k?.w=='bin',top=st.v=='top',pc=all?f.z/all*100:0,note=top?K.up(f.p):k?.n?t(k.n):f.no?t('Windows does not allow a look inside'):f.dir?t(f.f==1?'1 file':'{n} files',{n:num(f.f)}):y.n;
  return`<div class="szr${st.busy.has(f.p)?' dim':''}" data-sz="${esc(f.p)}"><button class="szb" data-act="${f.dir&&!bin?'szgo':'szmenu'}" data-v="${esc(f.p)}">${ic(bin?'trash':k?.w=='win'?'gear':y.i)}<span class="grow"><span class="szn"><b class="cut">${esc(label(f.p))}</b><span>${K.size(f.z)}</span></span><i class="use"><i style="width:${Math.max(.6,f.z/Math.max(1,max)*100).toFixed(1)}%"></i></i><span class="mute small szt"><span class="cut">${esc(note)}</span>${!top&&pc>=1?`<span>${Math.round(pc)}%</span>`:''}</span></span></button><button class="ic" data-act="szmenu" data-v="${esc(f.p)}" data-n="m" aria-label="${esc(t('More: {n}',{n:label(f.p)}))}">${ic('dots')}</button></div>`};
 const crumbs=()=>{const l=[];let p=st.p;while(p){l.unshift(p);if(K.same(p,st.root))break;p=K.up(p)}return`<div class="crumbs">${l.map((q,i)=>`<button data-act="szgo" data-v="${esc(q)}" class="cut"${i==l.length-1?' aria-current="true"':''}>${esc(i?label(q):q.slice(0,2))}</button>`).join(ic('right'))}</div>`};
 function storage(){
  if(st.s=='err')return`<div class="empty">${esc(st.e)}<div class="row" style="margin-top:12px"><button data-act="szback">${ic('restart')}${t('Try again')}</button></div></div>`;
  if(!st.drives)return`<p class="empty">${t('Opening…')}</p>`;
  if(st.s=='scan')return`<div class="szw" data-szh>${orb('pie')}<h2>${t('Going through drive {n}',{n:st.root.slice(0,2)})}</h2><b class="szp">0%</b><i class="use"><i></i></i><p data-szn>&nbsp;</p><p class="mute small cut" data-szc>&nbsp;</p><button data-act="szback">${t('Cancel')}</button></div>`;
  if(st.s!='ok')return`<div class="szs"><p class="mute">${t('Choose a drive. It only looks, nothing is changed.')}</p><div class="drv">${st.drives.map(v=>{const u=Math.round(100-v.free/v.size*100);return`<button data-act="szscan" data-v="${esc(v.p)}">${orb('drive')}<span class="grow"><b class="cut">${esc(K.drive(v))}</b><i class="use${u>90?' low':''}"><i style="width:${u}%"></i></i><span class="mute small">${t('{a} free of {b}',{a:K.size(v.free),b:K.size(v.size)})}</span></span>${ic('right')}</button>`}).join('')}</div></div>`;
  const v=st.drives.find(d=>K.same(d.p,st.root)),top=st.v=='top',l=top?st.top:st.d.l,max=Math.max(1,...l.map(f=>f.z)),u=v?Math.round(100-v.free/v.size*100):0,home=K.same(st.p,st.root),rest=home&&!top?Math.max(0,st.used-st.d.z):0;
  const line=(n,z)=>`<div class="szr flat"><span class="szb">${ic('dots')}<span class="grow"><span class="szn"><span class="mute cut">${esc(n)}</span><span>${K.size(z)}</span></span></span></span></div>`;
  return`<div class="szh">${v?`<div class="grow"><div class="szn"><b class="cut">${esc(K.drive(v))}</b><span class="mute small">${t('{a} free of {b}',{a:K.size(v.free),b:K.size(v.size)})}</span></div><i class="use${u>90?' low':''}"><i style="width:${u}%"></i></i></div>`:''}${btn('szback','drive',t('Another drive'))}${btn('szagain','restart',t('Go through it again'))}</div>
  <div class="szv"><div class="seg" role="group" aria-label="${t('Storage')}">${[['dir','Folders'],['top','Largest files']].map(([k,n])=>`<button data-act="szv" data-v="${k}" aria-pressed="${st.v==k}">${t(n)}</button>`).join('')}</div>${top?'':crumbs()}</div>
  <div class="szl" data-scroll>${l.map(f=>row(f,max,top?0:st.d.z)).join('')||none(t(st.d.no?'Windows does not allow a look inside':'This folder is empty.'))}${!top&&st.d.more?line(t('{n} more',{n:num(st.d.more.n)}),st.d.more.z):''}${rest>st.used*.01?line(t('Not visible for programs (parts of Windows, other users)'),rest):''}</div>`}

 /* ================= tidying up Downloads ================= */
 const KIND=[['pic','Pictures','image',/^(jpe?g|png|gif|bmp|webp|tiff?|heic|heif|avif|jfif|ico|svg|psd|raw|dng)$/],['vid','Videos','play',/^(mp4|mkv|avi|mov|webm|wmv|m4v|mpe?g|flv|3gp)$/],['mus','Music','music',/^(mp3|wav|flac|m4a|ogg|opus|aac|wma|mid)$/],['doc','Documents','text',/^(pdf|docx?|odt|rtf|txt|md|xlsx?|ods|csv|pptx?|odp|epub)$/],['ins','Installers','download',/^(exe|msi|msix|msixbundle|appx|appxbundle|msu)$/],['zip','Zip files','box',/^(zip|rar|7z|tar|gz|tgz|bz2|xz|iso)$/]];
 const ext=n=>/\.([^.\\ ]{1,12})$/.exec(n)?.[1].toLowerCase()||'',HALF=/^(crdownload|part|partial|opdownload|download|tmp|!ut|aria2)$/;
 const LOG='dm-tidy',log=()=>{const l=parse(get(LOG));return Array.isArray(l)?l.filter(r=>r&&!!r.demo==demo()&&typeof r.dir=='string'&&Array.isArray(r.g)&&r.g.every(g=>typeof g.f=='string'&&Array.isArray(g.l)&&g.l.every(x=>Array.isArray(x)&&x.length==2&&x.every(y=>typeof y=='string')))):[]},keepLog=l=>{const o=(parse(get(LOG))||[]).filter?.(r=>!!r?.demo!=demo())||[];put(LOG,JSON.stringify([...o,...l.slice(-5)]))};
 let dl={s:''},working=false;
 async function look(quiet){const me=dl.n=(dl.n||0)+1;if(!quiet)dl={s:'load',n:me};try{const pl=await K.places(),dir=pl.known.dl;if(!dir)throw Object.assign(new Error('missing'),{code:'missing'});const l=await K.back().list(dir,false);if(me!=dl.n)return;st.home=pl.known;
   const g=Object.fromEntries(KIND.map(k=>[k[0],[]])),stay=[],half=[];for(const f of l){if(f.dir){stay.push(f);continue}const x=ext(f.n),k=KIND.find(k=>k[3].test(x));HALF.test(x)?half.push(f):k?g[k[0]].push(f):stay.push(f)}
   /* a browser may still be writing the file whose unfinished half lies next to it */
   for(const h of half)for(const k in g){const b=h.n.replace(/\.[^.]+$/,'');g[k]=g[k].filter(f=>f.n!=b||(stay.push(f),false))}
   dl={s:'ok',n:me,dir,g,stay:[...stay,...half],demo:demo()}}catch(e){if(me!=dl.n)return;dl={s:'err',n:me,e:K.why(e)}}redraw()}
 const skip=k=>S.tidyno.includes(k),plan=()=>KIND.filter(k=>dl.g[k[0]].length&&!skip(k[0]));
 async function tidy(){if(working||dl.s!='ok')return;const jobs=plan().map(k=>[t(k[1]),dl.g[k[0]].map(f=>f.n)]),dir=dl.dir;if(!jobs.length)return;working=true;redraw();const run={at:Date.now(),dir,demo:demo(),g:[]},bad=[];let n=0;const old=log();
  try{await K.work(async()=>{for(const[f,l]of jobs)for(let i=0;i<l.length;i+=100){const r=await K.back().sort(dir,f,l.slice(i,i+100));bad.push(...r.bad);if(r.ok.length){const g=run.g.find(g=>g.f==f);if(g)g.l.push(...r.ok);else run.g.push({f,made:r.made,l:r.ok});n+=r.ok.length;keepLog([...old,run])}}})}catch(e){bad.push({x:K.base(dir),c:code(e)})}
  working=false;K.reload();await look(true);if(n)toast((n==1?t('1 file is in its folder now.'):t('{n} files are in their folders now.',{n}))+fail(bad),{title:t('Downloads tidied up'),kind:'tidy',ms:12000,acts:[{n:t('Undo'),f:undo}]});else say(fail(bad).trim()||t('Nothing to tidy up.'))}
 const fail=b=>b.length?' '+t('Left in place: {n}.',{n:b.length})+' '+b[0].x+': '+K.why(b[0]):'';
 async function undo(){const l=log(),r=l.at(-1);if(working||!r)return;working=true;redraw();let n=0;const bad=[],left=[];
  try{await K.work(async()=>{for(const g of[...r.g].reverse()){const keep_=[];for(let i=0;i<g.l.length;i+=100){const part=g.l.slice(i,i+100),last=i+100>=g.l.length;let q;try{q=await K.back().unsort(r.dir,g.f,g.made&&last,part)}catch(e){keep_.push(...part);bad.push({x:g.f,c:code(e)});continue}n+=q.ok.length;for(const b of q.bad){bad.push(b);if(b.c!='missing')keep_.push(part.find(x=>x[0]==b.x)||[])}}if(keep_.length)left.push({...g,l:keep_.filter(x=>x.length==2)})}})}finally{working=false}
  /* what could not be moved back now can be tried again; what is not there any more is forgotten */
  keepLog(left.length?[...l.slice(0,-1),{...r,g:left}]:l.slice(0,-1));K.reload();await look(true);const miss=bad.filter(b=>b.c=='missing').length,other=bad.filter(b=>b.c!='missing');
  toast((n==1?t('1 file is back in its place.'):t('{n} files are back in their place.',{n}))+(miss?' '+t('Not there any more: {n}.',{n:miss}):'')+fail(other),{title:t('Undone'),kind:'tidy',ms:9000})}
 function show(k){const x=KIND.find(y=>y[0]==k),l=x?dl.g[k]:dl.stay;ask({title:t(x?x[1]:'Stays in place'),wide:1,fields:[{type:'raw',html:`<ul class="zl" data-scroll>${l.map(f=>`<li>${ic(K.type(f).i)}<span class="grow cut">${esc(f.n)}</span><span class="mute small">${f.dir?'':K.size(f.z)}</span></li>`).join('')}</ul>`}],cancel:t('Close')})}
 function downloads(){if(dl.s=='err')return`<div class="empty">${esc(dl.e)}<div class="row" style="margin-top:12px"><button data-act="szlook">${ic('restart')}${t('Try again')}</button></div></div>`;if(dl.s!='ok')return`<p class="empty">${t('Opening…')}</p>`;
  const p=plan(),n=p.reduce((a,k)=>a+dl.g[k[0]].length,0),r=log().at(-1),sum=l=>l.reduce((a,f)=>a+f.z,0),cards=KIND.filter(k=>dl.g[k[0]].length),un=r?`<button data-act="szundo" ${working?'disabled':''}>${ic('undo')}<span>${t('Undo the last tidying')}</span></button>`:'';
  const names=l=>l.slice(0,2).map(f=>f.n).join(', ')+(l.length>2?' '+t('and {n} more',{n:l.length-2}):'');
  return`<div class="szl szd" data-scroll>${cards.length?`<p class="mute">${t('Files that lie loose in Downloads go into these folders. Unfinished downloads and existing folders are left alone.')}</p><div class="szc">${cards.map(([k,name])=>{const l=dl.g[k];return`<div class="szk${skip(k)?' off':''}"><button data-act="szshow" data-v="${k}" aria-label="${esc(t('Files: {n}',{n:t(name)}))}">${orb({pic:'image',vid:'play',mus:'music',doc:'text',ins:'download',zip:'layers'}[k])}<span class="grow"><b>${t(name)}</b><span class="mute small">${t(l.length==1?'1 file':'{n} files',{n:l.length})}, ${K.size(sum(l))}</span><span class="mute small cut">${esc(names(l))}</span></span></button><input type="checkbox" role="switch" data-tidy="${k}" ${skip(k)?'':'checked'} ${working?'disabled':''} aria-label="${esc(t(name))}"></div>`}).join('')}</div>`:`<div class="szw">${orb('download')}<h2>${t('Downloads is tidy')}</h2><p class="mute">${t('No loose files that would belong in a folder.')}</p></div>`}
  ${dl.stay.length?`<button class="more" data-act="szshow" data-v="stay">${t('Stays in place: {n}',{n:dl.stay.length})}</button>`:''}</div>
  <div class="szf">${un}<span class="grow"></span><button data-act="szdl">${ic('folder')}<span>${t('Open Downloads')}</span></button>${cards.length?`<button class="p" data-act="sztidy" ${n&&!working?'':'disabled'}>${ic('tidy')}<span>${working?t('Tidying up…'):n?t(n==1?'Tidy up 1 file':'Tidy up {n} files',{n}):t('Tidy up')}</span></button>`:''}</div>`}

 function view(w){const tab=w.a.cat=='dl'?'dl':'use',head=`<div class="szx"><div class="seg" role="group" aria-label="${t('Storage')}">${[['use','What takes up space','pie'],['dl','Tidy up Downloads','tidy']].map(([k,n,i])=>`<button data-act="sztab" data-v="${k}" aria-pressed="${tab==k}">${ic(i)}<span class="cut">${t(n)}</span></button>`).join('')}</div></div>`;
  if(!K.ready())return`<div class="sz">${head}<div class="empty">${t('To show the files of this computer, allow starting programs.')}<div class="row" style="margin-top:12px"><button class="p" data-act="${WinApp.perm=='denied'?'wman':'wallow'}">${ic('check')}${t(WinApp.perm=='denied'?'Permissions':'Allow')}</button></div></div></div>`;
  back();if(tab=='use'&&!st.drives)drives();if(tab=='dl'&&(!dl.s||dl.s=='ok'&&dl.demo!=demo()))look();
  return`<div class="sz">${head}${demo()?`<p class="demo small">${ic('info')}<span>${t(tab=='use'?'Sample. A browser can’t see your computer; the Windows app shows your own drives here.':'Sample files. A browser can’t see your computer; the Windows app shows your own files here.')}</span></p>`:''}${tab=='use'?storage():downloads()}</div>`}
 function after(){progress()}
 /* new files may have come while the window was in the back */
 window.addEventListener('focus',()=>{const w=win_();if(WinApp.on&&w&&!w.min&&w.a.cat=='dl'&&dl.s=='ok'&&!working&&!$('dlg').open)look(true)});
 const back_=()=>{if(st.s=='scan'){st.run++;back().stop()}Object.assign(st,{s:'',d:null,top:null,drives:null});redraw()};
 const acts={szopen:e=>openWin('space',{cat:e.dataset.v}),sztab(e){const w=winOf(e);w.a.cat=e.dataset.v;if(e.dataset.v=='dl'&&dl.s&&dl.s!='load')look(true);drawBody(w);saveSoon()},szscan:e=>scan(e.dataset.v),szagain:()=>scan(st.root),szback:back_,szgo:e=>open(e.dataset.v),szv(e){st.v=e.dataset.v;redraw()},
  szmenu(e){const r=e.getBoundingClientRect(),m=e.dataset.n;menu(m?r.right-240:r.left+30,m?r.bottom:r.top+30,items(e.dataset.v))},szlook:()=>look(),szshow:e=>show(e.dataset.v),sztidy:tidy,szundo:undo,szdl:()=>dl.dir&&K.goto(dl.dir)};
 const toggle=(k,on)=>{S.tidyno=on?S.tidyno.filter(x=>x!=k):[...new Set([...S.tidyno,k])];save();redraw()};
 return{view,after,acts,toggle,menuOf:p=>items(p),start:root=>{openWin('space',{cat:'use'});if(K.ready()){back();scan(root)}},script:()=>PSH_BASE+SCAN+PSH_LOOP}
})();
V.space=w=>Space.view(w);
