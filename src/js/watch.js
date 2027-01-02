'use strict';
/* =====================================================================
   WATCH: clipboard history and screen time, and the eyes of game mode.

   One hidden PowerShell (js/psh.js) serves all, and runs only while one
   of them is switched on. Once a second it looks at
     the number Windows gives the clipboard; the text is read only when it
       changed. What a password manager marks as not for the history is
       left out, as Windows' own history does,
     the program in front. It counts while the mouse or keyboard was used
       in the last five minutes, or a program keeps the screen on (a film).
   Only the name of the program is kept, no window titles and no websites.

   Everything stays on this computer, under keys of its own: dm-clip and
   dm-scr. Neither goes into a backup file. A browser shows samples.
   S.clip, S.scr: on or off   S.clkeep: days   S.stlim: hours a day
   ===================================================================== */
Object.assign(I,{clip:'M8 6H6v14h12V6h-2M9 4h6v4H9zM9 12.500h6M9 16h4',pin:'M9 4h6l-.8 6 2.800 3.500H7L9.800 10zM12 13.500V20',hour:'M7 4h10M7 20h10M8 4c0 4.500 8 5.500 8 8s-8 3.500-8 8M16 4c0 4.500-8 5.500-8 8s8 3.500 8 8'});
const Watch=(()=>{
 const EYE=String.raw`Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition ('using System;using System.Text;using System.Collections.Generic;using System.Diagnostics;using System.Runtime.InteropServices;
public static class DmEye{
[StructLayout(LayoutKind.Sequential)] struct LI{public uint s;public uint t;}
[StructLayout(LayoutKind.Sequential)] struct RC{public int l,t,r,b;}
[StructLayout(LayoutKind.Sequential)] struct MI{public int s;public RC m,w;public uint f;}
delegate bool P(IntPtr h,IntPtr l);
[DllImport(~user32.dll~)] static extern bool IsZoomed(IntPtr h);
[DllImport(~user32.dll~)] static extern bool GetWindowRect(IntPtr h,out RC r);
[DllImport(~user32.dll~)] static extern IntPtr MonitorFromWindow(IntPtr h,uint f);
[DllImport(~user32.dll~)] static extern bool GetMonitorInfoW(IntPtr m,ref MI i);
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)] static extern int GetClassNameW(IntPtr h,StringBuilder s,int n);
[DllImport(~shell32.dll~)] static extern int SHQueryUserNotificationState(out int s);
[DllImport(~kernel32.dll~)] static extern IntPtr OpenProcess(uint a,bool i,uint p);
[DllImport(~kernel32.dll~,CharSet=CharSet.Unicode)] static extern bool QueryFullProcessImageNameW(IntPtr h,uint f,StringBuilder s,ref int n);
[DllImport(~kernel32.dll~)] static extern bool CloseHandle(IntPtr h);
[DllImport(~user32.dll~)] static extern uint GetClipboardSequenceNumber();
[DllImport(~user32.dll~)] static extern IntPtr GetForegroundWindow();
[DllImport(~user32.dll~)] static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
[DllImport(~user32.dll~)] static extern bool EnumChildWindows(IntPtr h,P p,IntPtr l);
[DllImport(~user32.dll~)] static extern bool GetLastInputInfo(ref LI i);
[DllImport(~powrprof.dll~)] static extern uint CallNtPowerInformation(int l,IntPtr i,uint n,out uint o,uint m);
static readonly string U=((char)31).ToString(),V=((char)30).ToString();
static Dictionary<uint,string[]> names=new Dictionary<uint,string[]>();static Dictionary<string,long> sum=new Dictionary<string,long>();static Dictionary<string,string> desc=new Dictionary<string,string>();
static Stopwatch W=Stopwatch.StartNew();static long last;
static string Clean(string s){StringBuilder b=new StringBuilder();foreach(char c in s??~~)b.Append(char.IsControl(c)?(char)32:c);return b.ToString().Trim();}
public static uint Seq(){return GetClipboardSequenceNumber();}
static string Text(){System.Windows.Forms.IDataObject d=System.Windows.Forms.Clipboard.GetDataObject();if(d==null||d.GetDataPresent(~ExcludeClipboardContentFromMonitorProcessing~)||d.GetDataPresent(~Clipboard Viewer Ignore~))return ~~;
if(d.GetDataPresent(~CanIncludeInClipboardHistory~)){System.IO.Stream m=d.GetData(~CanIncludeInClipboardHistory~) as System.IO.Stream;if(m!=null&&m.ReadByte()==0)return ~~;}return d.GetDataPresent(~UnicodeText~)?(d.GetData(~UnicodeText~) as string)??~~:~~;}
public static string Copied(){string r=~~;Exception x=null;System.Threading.Thread t=new System.Threading.Thread(delegate(){try{r=Text();}catch(Exception e){x=e;}});t.SetApartmentState(System.Threading.ApartmentState.STA);t.IsBackground=true;t.Start();if(!t.Join(5000))throw new Exception(~slow~);if(x!=null)throw new Exception(x.Message);return r;}
static string[] Of(uint p){string[] r;if(names.TryGetValue(p,out r))return r;r=new string[]{~~,~~,~0~};try{string f=~~;IntPtr h=OpenProcess(0x1000,false,p);if(h!=IntPtr.Zero){StringBuilder b=new StringBuilder(1024);int n=1024;if(QueryFullProcessImageNameW(h,0,b,ref n))f=b.ToString();CloseHandle(h);}
if(f!=~~){r[0]=Clean(System.IO.Path.GetFileNameWithoutExtension(f));string g=f.ToLowerInvariant();foreach(string d in new string[]{~\\steamapps\\common\\~,~\\epic games\\~,~\\riot games\\~,~\\gog games\\~,~\\gog galaxy\\games\\~,~\\ubisoft game launcher\\games\\~,~\\ea games\\~,~\\origin games\\~,~\\xboxgames\\~,~\\rockstar games\\~,~\\roblox\\~})if(g.Contains(d))r[2]=~1~;try{r[1]=Clean(FileVersionInfo.GetVersionInfo(f).FileDescription);}catch(Exception){}}
else using(Process q=Process.GetProcessById((int)p))r[0]=Clean(q.ProcessName);}catch(Exception){}if(names.Count>200)names.Clear();names[p]=r;return r;}
public static string[] Who(){IntPtr h=GetForegroundWindow();if(h==IntPtr.Zero)return new string[]{~~,~~,~0~};uint p;GetWindowThreadProcessId(h,out p);string[] r=Of(p);
if(r[0]==~ApplicationFrameHost~){uint c=0;EnumChildWindows(h,delegate(IntPtr k,IntPtr l){uint q;GetWindowThreadProcessId(k,out q);if(q!=p){c=q;return false;}return true;},IntPtr.Zero);if(c!=0)r=Of(c);}return r;}
public static string Front(){IntPtr h=GetForegroundWindow();string[] r=Who();int full=0,st=0;if(h!=IntPtr.Zero){StringBuilder c=new StringBuilder(80);GetClassNameW(h,c,80);string z=c.ToString();RC a;MI i=new MI();i.s=40;if(z!=~Progman~&&z!=~WorkerW~&&!IsZoomed(h)&&GetWindowRect(h,out a)&&GetMonitorInfoW(MonitorFromWindow(h,2),ref i)&&a.l<=i.m.l&&a.t<=i.m.t&&a.r>=i.m.r&&a.b>=i.m.b)full=1;}if(SHQueryUserNotificationState(out st)!=0)st=0;return r[0]+U+r[1]+U+full+U+(st==3?1:0)+U+r[2];}
static bool Here(){LI i=new LI();i.s=8;if(!GetLastInputInfo(ref i))return true;uint a=unchecked((uint)Environment.TickCount-i.t);if(a<300000)return true;uint o;return a<14400000&&CallNtPowerInformation(16,IntPtr.Zero,0,out o,4)==0&&(o&2)!=0;}
public static void Tick(bool count){long n=W.ElapsedMilliseconds,d=n-last;last=n;if(!count||d<=0)return;if(d>5000)d=1000;if(!Here())return;string[] r=Who();if(r[0]==~~||r[0]==~LockApp~||r[0]==~LogonUI~||r[0]==~Idle~||r[0].EndsWith(~.scr~))return;long s;sum.TryGetValue(r[0],out s);sum[r[0]]=s+d;desc[r[0]]=r[1];}
public static string Take(){StringBuilder o=new StringBuilder();foreach(KeyValuePair<string,long> k in sum){if(o.Length>0)o.Append(V);o.Append(k.Key).Append(U).Append(desc[k.Key]).Append(U).Append(k.Value);}sum.Clear();return o.ToString();}}' -replace '~',[string][char]34);
$global:clip='0';$global:use='0';$global:game='0';$global:g='';$global:seq=[DmEye]::Seq();$try=0;$n=0;
function Calm($v){$k='Normal';if($v -eq '1'){$k='BelowNormal'};$q=(Get-CimInstance Win32_Process -Filter ('ProcessId='+$PID)).ParentProcessId;$l=@($q)+@(Get-CimInstance Win32_Process -Filter ('ParentProcessId='+$q) | Where-Object {$_.Name -eq 'powershell.exe'} | ForEach-Object {$_.ProcessId});foreach($i in $l){try{(Get-Process -Id $i).PriorityClass=$k}catch{}}};
function Run($a){if($a[1] -eq 'calm'){Calm $a[2];return ''};if($a[1] -ne 'set'){throw 'unknown'};if($a[2] -eq '1' -and $global:clip -ne '1'){$global:seq=[DmEye]::Seq()};$global:clip=$a[2];$global:use=$a[3];$global:game=$a[4];$global:g='';return ''};
Say 'READY';$r=Feed;$t=$r.ReadLineAsync();
while($true){[DmEye]::Tick($use -eq '1');$n++;if($n -ge 10){$n=0;$o=[DmEye]::Take();if($o){Say ('U'+$o)}};
if($game -eq '1'){$f=[DmEye]::Front();if($f -cne $g){$global:g=$f;Say ('G'+$f)}};
if($clip -eq '1'){$q=[DmEye]::Seq();if($q -ne $seq){try{$x=[DmEye]::Copied();$global:seq=$q;$try=0;if($x -and $x.Length -le 50000){Say ('C'+[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($x))+$u+[DmEye]::Who()[1])}}catch{$try++;if($try -gt 4){$global:seq=$q;$try=0}}}};
if($t.Wait(1000)){$l=$t.Result;if($null -eq $l){break};$a=@($l.Split([char]31));try{$o=Run $a;Say ('R'+$a[0]+$u+'1'+$u+$o)}catch{Say ('R'+$a[0]+$u+'0'+$u+(Why $_))};$t=$r.ReadLineAsync()}}`;
 let p=null,sent='',busy=false,next=0,fails=0;const want=()=>!SCR&&WinApp.on&&WinApp.perm=='granted'&&(S.clip||S.scr||S.gm);let calm_=false;
 function line(l){if(l[0]=='C'){const[b,who]=l.slice(1).split('\x1f');try{Clip.add(new TextDecoder().decode(Uint8Array.from(atob(b),c=>c.charCodeAt(0))),who||'')}catch(e){}}
  else if(l[0]=='G'){const[e,n,f,x,g]=l.slice(1).split('\x1f');Game.see({e,n,full:f=='1',d3d:x=='1',dir:g=='1'})}
  else if(l[0]=='U')Use.add(l.slice(1).split('\x1e').map(r=>r.split('\x1f')).filter(r=>r[0]&&+r[2]>0&&+r[2]<6e4))}
 async function sync(){if(!want()){if(p&&!busy){p.stop();p=null;sent='';Game.see(null)}return}const f=[S.clip?1:0,S.scr?1:0,S.gm?1:0];if(busy||p?.on&&sent==f.join()||Date.now()<next)return;busy=true;
  try{p||=Psh(EYE,{share:true,line,gone(){sent=''}});await p.ask('set',f,20000);sent=f.join();fails=0}catch(e){sent='';next=Date.now()+Math.min(6e5,1e4*2**fails++)}busy=false}
 setInterval(sync,1000);
 return{sync,script:()=>PSH_BASE+EYE,calm(v){if(v==calm_)return;calm_=v;if(p?.on)p.ask('calm',[v?1:0],20000).catch(()=>{})},get on(){return!!p?.on},reread(){Clip.reread();Use.reread()}}
})();
/* shown instead of the content while Windows may not be asked, or while the user has not switched it on */
const watchAsk=(o,k,title,text)=>PC.kit.ready()?`<div class="szw">${orb(o)}<h2>${t(title)}</h2><p class="mute">${t(text)}</p><button class="p" data-act="wton" data-v="${k}">${ic('check')}<span>${t('Switch on')}</span></button></div>`:`<div class="empty">${t('This needs the permission to start programs.')}<div class="row" style="margin-top:12px"><button class="p" data-act="${WinApp.perm=='denied'?'wman':'wallow'}">${ic('check')}${t(WinApp.perm=='denied'?'Permissions':'Allow')}</button></div></div>`;

/* ================= clipboard history ================= */
const Clip=(()=>{
 const demo=()=>!WinApp.on,win_=()=>S.wins.find(w=>w.app=='clip'),redraw=()=>calm(()=>{const w=win_();if(w)drawBody(w)}),MAX=200;let L=null,was=null;
 const SAMPLE=()=>{const h=S.lang=='hu',m=n=>Date.now()-n*6e4;return[['https://www.youtube.com/watch?v=dQw4w9WgXcQ',2,'Google Chrome'],[h?'Szia! A holnapi találkozó 10 óra helyett fél 11-kor lesz.':'Hi! Tomorrow’s meeting is at 10:30 instead of 10.',14,'Discord'],['#4a63c8',31,'Visual Studio Code'],['1117 Budapest, Példa utca 12.',52,'Google Chrome',1],['const sum = list.reduce((a, b) => a + b, 0);\nconsole.log(sum);\nreturn sum / list.length;',95,'Visual Studio Code'],[h?'Tej, kenyér, vaj, 6 tojás, paradicsom':'Milk, bread, butter, 6 eggs, tomatoes',1500,'Notepad'],['valaki@example.com',1640,'Google Chrome']].map(([x,a,s,p])=>({id:uid(),t:x,at:m(a),s,pin:!!p}))};
 function list(){if(L&&was==demo())return L;was=demo();if(was)return L=SAMPLE();const l=parse(get('dm-clip'));L=(Array.isArray(l)?l:[]).filter(x=>x&&typeof x.t=='string'&&x.t).map(x=>({id:/^[a-z0-9]{1,20}$/.test(x.id)?x.id:uid(),t:x.t,at:+x.at||0,s:String(x.s||'').slice(0,80),pin:!!x.pin}));prune();return L}
 /* pinned ones stay; of the others the newest, as many as fit in the space a page has */
 function prune(){const old=S.clkeep?Date.now()-S.clkeep*864e5:0;let n=0,z=0;L=L.filter(x=>{if(x.pin){z+=x.t.length;return true}z+=x.t.length;return x.at>=old&&++n<=MAX&&z<=8e5})}
 function store(){prune();if(demo())return;while(!put('dm-clip',J_(L))){const i=L.findLastIndex(x=>!x.pin);if(i<0)break;L.splice(i,1)}}
 /* Windows ends a line in another way than this page, and one text must not count as two */
 function add(x,s=''){x=x.replace(/\r\n?/g,'\n');if(!S.clip||!x.trim())return;const l=list(),o=l.find(y=>y.t==x);if(o){o.at=Date.now();L=[o,...l.filter(y=>y!=o)]}else L=[{id:uid(),t:x,at:Date.now(),s:s.slice(0,80),pin:false},...l];store();redraw()}
 const one=id=>list().find(x=>x.id==id),kind=x=>/^https?:\/\/\S+$/i.test(x)?'globe':/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(x)?'mail':'text',color=x=>/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(x)?x:'';
 async function take(x){if(!x)return;await copy(x.t);const o=one(x.id);if(o){o.at=Date.now();L=[o,...L.filter(y=>y!=o)];store();redraw()}}
 const back=l=>()=>{/* what was copied since then stays */L=[...L.filter(x=>!l.includes(x)),...l];store();redraw()},del=x=>{if(!x)return;const l=[...list()];L=l.filter(y=>y!=x);store();redraw();say(t('Deleted'),back(l))},pin=x=>{if(x){x.pin=!x.pin;store();redraw()}};
 function clear(){const l=[...list()];L=l.filter(x=>x.pin);store();redraw();say(t(L.length?'Only the pinned ones stay':'The history is empty now'),back(l))}
 const note=x=>{const n={id:uid(),title:'',body:x.t,pin:false,at:Date.now()};S.notes.push(n);S.cur=n.id;save();refresh();openWin('notes');S.wins.filter(w=>w.app=='notes').forEach(drawBody)};
 const menuOf=id=>{const x=one(id);return x?[{n:t('Copy'),i:'copy',f:()=>take(x)},kind(x.t)=='globe'?{n:t('Open website'),i:'globe',f:()=>Launcher.web(x.t.trim())}:null,{n:t('Save as a note'),i:'note',f:()=>note(x)},{n:t(x.pin?'Unpin':'Pin'),i:'pin',f:()=>pin(x)},'-',{n:t('Delete'),i:'trash',f:()=>del(x)}].filter(Boolean):null};
 const when=v=>{const d=iso(new Date(v));return(d==T()?'':d==T(-1)?t('Yesterday')+', ':long(d,{month:'short',day:'numeric'})+', ')+clock(new Date(v))};
 function rows(w){const q=fold((ts(w).q||'').trim()),l=[...list()].sort((a,b)=>b.pin-a.pin||b.at-a.at).filter(x=>!q||fold(x.t).includes(q)||fold(x.s).includes(q));return l.map(x=>`<div class="clr" data-clp="${x.id}"><button data-act="clcopy" data-v="${x.id}" aria-label="${esc(t('Copy')+': '+x.t.slice(0,80))}">${color(x.t)?`<i class="clc" style="background:${color(x.t)}"></i>`:ic(kind(x.t))}<span class="grow"><span class="clt">${esc(x.t.trim().slice(0,400))}</span><small class="mute cut">${esc([x.s,when(x.at)].filter(Boolean).join(', '))}</small></span></button><button class="ic${x.pin?' on':''}" data-act="clpin" data-v="${x.id}" aria-pressed="${x.pin}" aria-label="${esc(t(x.pin?'Unpin':'Pin'))}">${ic('pin')}</button>${btn('clmenu','dots',t('More: {n}',{n:x.t.slice(0,40)}),`data-v="${x.id}"`)}</div>`).join('')||none(t(q?'Nothing matches. Try fewer letters.':'Nothing yet. What you copy appears here.'))}
 function view(w){if(!demo()&&!(S.clip&&PC.kit.ready()))return`<div class="sz">${watchAsk('clip','clip','Clipboard history','Keeps the text you copy anywhere in Windows, so you can use it again later. It stays on this computer. Most password managers are left out, but a password copied from elsewhere would be kept too.')}</div>`;
  return`<div class="sz">${demo()?`<p class="demo small">${ic('info')}<span>${t('Sample. In the Windows app your own copied texts are here.')}</span></p>`:''}<div class="szv clq"><input type="search" class="grow" data-clq value="${esc(ts(w).q||'')}" placeholder="${t('Search in what you copied')}" aria-label="${t('Search')}">${btn('clset','tune',t('Clipboard settings'))}</div><div class="szl clp" data-scroll>${rows(w)}</div><div class="szf"><p class="mute small grow">${t('One click copies it again.')}</p><button data-act="clclear" ${list().some(x=>!x.pin)?'':'disabled'}>${ic('trash')}<span>${t('Clear')}</span></button></div></div>`}
 const acts={clcopy:e=>take(one(e.dataset.v)),clpin:e=>pin(one(e.dataset.v)),clmenu(e){const r=e.getBoundingClientRect();menu(r.right-220,r.bottom,menuOf(e.dataset.v)||[])},clclear:clear,clset:()=>openWin('settings',{cat:'time'}),wton(e){S[e.dataset.v]=true;upd();Watch.sync()}};
 return{view,add,acts,menuOf,seek(w,v){ts(w).q=v;els.get(w.id).querySelector('.clp').innerHTML=rows(w)},reread(){L=null;redraw()},get list(){return list()}}
})();
V.clip=w=>Clip.view(w);

/* ================= screen time ================= */
const Use=(()=>{
 const demo=()=>!WinApp.on,H=36e5,win_=()=>S.wins.find(w=>w.app=='use'),KEEP=35;let B=null,was=null,v='day',day_='';
 const dur=ms=>Tmr.dur(Math.floor(ms/6e4)*6e4,false),sum=o=>Object.values(o||{}).reduce((a,x)=>a+x,0),blank=()=>({a:{},h:Array(24).fill(0)});
 function SAMPLE(){const P=[['chrome','Google Chrome',96],['cs2','Counter-Strike 2',70],['discord','Discord',34],['code','Visual Studio Code',42],['spotify','Spotify',16],['explorer',S.lang=='hu'?'Windows Intéző':'Windows Explorer',9]],d={},now=new Date();
  for(let i=0;i<14;i++){const o=d[T(-i)]=blank(),k=.55+((i*7+3)%10)/12,end=i?24:now.getHours()+now.getMinutes()/60;for(let h=0;h<24;h++){const f=h<8||h>22?0:(h<14?.35:h<17?.6:.95)*k*(.65+((h*5+i*3)%7)/12),part=clamp(end-h,0,1);o.h[h]=Math.min(.98,f)*part*H}const all=sum(o.h),w=P.map((p,j)=>p[2]*(.6+((i*5+j*3)%8)/8)),W_=w.reduce((a,x)=>a+x,0);P.forEach((p,j)=>o.a[p[0]]=all*w[j]/W_)}return{n:Object.fromEntries(P.map(p=>[p[0],p[1]])),d,w:''}}
 function data(){if(B&&was==demo())return B;was=demo();if(was)return B=SAMPLE();const o=parse(get('dm-scr'))||{};B={n:{},d:{},w:String(o.w||'')};const ok=x=>typeof x=='number'&&x>0&&x<=864e5;
  for(const[k,x]of Object.entries(o.d||{}))if(/^\d{4}-\d\d-\d\d$/.test(k)&&x)B.d[k]={a:Object.fromEntries(Object.entries(x.a||{}).filter(e=>ok(e[1])).slice(0,200)),h:Array.from({length:24},(_,i)=>ok(x.h?.[i])?Math.min(H,x.h[i]):0)};
  for(const[k,x]of Object.entries(o.n||{}))B.n[k]=String(x).slice(0,80);return B}
 function store(){for(const k of Object.keys(B.d).sort().slice(0,-KEEP))delete B.d[k];if(!demo())put('dm-scr',J_(B))}
 function add(l){if(!S.scr||!l.length)return;const b=data(),d=b.d[T()]||=blank(),h=new Date().getHours();for(const[e,n,ms]of l){const k=e.toLowerCase().slice(0,80);b.n[k]=(n||e).slice(0,80);d.a[k]=(d.a[k]||0)+ +ms;d.h[h]=Math.min(H,d.h[h]+ +ms)}
  const all=sum(d.a);if(S.stlim&&all>=S.stlim*H&&b.w!=T()){b.w=T();const n=dur(all);notify('You have spent {n} at the computer today.',{n},'win:use',[],{title:t('Screen time'),stay:true,kind:'use'});WinApp.ping(t('You have spent {n} at the computer today.',{n}))}
  store();show()}
 const show=()=>calm(()=>{Widgets.redo('scr');const w=win_();if(w&&!w.min&&!document.hidden)drawBody(w)});
 const name=k=>data().n[k]||k,cur=()=>day_||T(),shift=n=>{const d=new Date(cur()+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
 const dn=d=>d==T()?t('Today'):d==T(-1)?t('Yesterday'):long(d,{weekday:'long',month:'long',day:'numeric'});
 /* bars: [value, name below, full name, action]; the numbers on the left are the quiet lines */
 function bars(l,max,step,cls){return`<div class="ubar ${cls}" style="--n:${l.length}"><div class="ugrid" aria-hidden="true">${Array.from({length:Math.round(max/step)+1},(_,i)=>`<i style="bottom:${i*step/max*100}%"><span>${i*step<H?i?t('{n} min',{n:i*step/6e4}):'0':t('{n} h',{n:i*step/H})}</span></i>`).join('')}</div><div class="ucols">${l.map(([x,n,full,day],i)=>{const tip=`${full}: ${x>0?dur(x):t('nothing')}`;return`<${day?`button data-act="usday" data-v="${day}"`:'div tabindex="0" role="img"'} class="ucol${i<l.length*.2?' a':i>=l.length*.8?' z':''}" aria-label="${esc(tip)}"><span class="ub" style="height:${(x/max*100).toFixed(1)}%"></span><span class="utip" aria-hidden="true"><b>${x>0?dur(x):'0'}</b>${esc(full)}</span><small aria-hidden="true">${n}</small></${day?'button':'div'}>`}).join('')}</div></div>`}
 const progs=(a,n=99)=>{const l=Object.entries(a).sort((x,y)=>y[1]-x[1]),all=sum(a),max=l[0]?.[1]||1,few=l.filter(x=>x[1]>=6e4),r=few.slice(0,n);return r.map(([k,x])=>`<div class="szr flat"><span class="szb">${ic(k=='explorer'?'folder':guess(name(k),'app'))}<span class="grow"><span class="szn"><b class="cut">${esc(name(k))}</b><span>${dur(x)}</span></span><i class="use"><i style="width:${Math.max(.6,x/max*100).toFixed(1)}%"></i></i><span class="mute small szt">${Math.round(x/all*100)}%</span></span></span></div>`).join('')};
 function view(w){if(!demo()&&!(S.scr&&PC.kit.ready()))return`<div class="sz">${watchAsk('hour','scr','Screen time','Shows how long you use the computer and which programs. Only the names of the programs are kept, on this computer; no window titles and no websites.')}</div>`;
  const b=data(),wk=Array.from({length:7},(_,i)=>T(i-6)),week=v=>wk.map(d=>[sum(b.d[d]?.a),long(d,{weekday:'short'}),dn(d),d]);let head,chart,a;
  if(v=='week'){const l=week(),all=l.reduce((s,x)=>s+x[0],0),n=l.filter(x=>x[0]>0).length||1,top=Math.max(H,...l.map(x=>x[0]))/H,step=[1,2,3,4,6,8].find(s=>top<=s*4)||8;head=`<div class="ush"><div class="grow"><b class="ust">${dur(all)}</b><p class="mute small">${t('Last 7 days')}. ${t('Daily average: {n}',{n:dur(all/n)})}</p></div></div>`;chart=bars(l,Math.ceil(top/step)*step*H,step*H,'wk');a={};for(const d of wk)for(const[k,x]of Object.entries(b.d[d]?.a||{}))a[k]=(a[k]||0)+x}
  else{const d=b.d[cur()]||blank(),first=Object.keys(b.d).sort()[0]||T(),old=Object.entries(b.d).filter(([k,x])=>k<cur()&&k>=shift(-7)&&sum(x.a)>0),avg=old.length?old.reduce((s,[,x])=>s+sum(x.a),0)/old.length:0;a=d.a;
   head=`<div class="ush">${btn('usgo','left',t('Previous day'),`data-n="-1" ${cur()>first?'':'disabled'}`)}<div class="grow"><b class="ust">${dur(sum(a))}</b><p class="mute small">${esc(dn(cur()))}${avg?`. ${t('Average of the days before: {n}',{n:dur(avg)})}`:''}</p></div>${btn('usgo','right',t('Next day'),`data-n="1" ${cur()<T()?'':'disabled'}`)}</div>`;
   chart=bars(d.h.map((x,h)=>[x,h%6?'':two_(h),`${two_(h)}–${two_((h+1)%24)}`]),H,H/2,'dy')}
  const p=progs(a);
  return`<div class="sz">${demo()?`<p class="demo small">${ic('info')}<span>${t('Sample. In the Windows app your own programs are here.')}</span></p>`:''}<div class="szx"><div class="seg" role="group" aria-label="${t('Screen time')}">${[['day','Day'],['week','Week']].map(([k,n])=>`<button data-act="usv" data-v="${k}" aria-pressed="${v==k}">${t(n)}</button>`).join('')}</div>${btn('clset','tune',t('Screen time settings'))}</div><div class="szl usl" data-scroll>${head}${chart}<h2 class="gh">${t('Programs')}</h2>${p||none(t(v=='day'&&cur()==T()?'Counting has just started. The first minutes appear here soon.':'Nothing on this day.'))}</div>${demo()?'':`<div class="szf"><p class="mute small grow">${t('Only the names of programs are kept, for {n} days, on this computer.',{n:KEEP})}</p><button data-act="usclear">${ic('trash')}<span>${t('Clear')}</span></button></div>`}</div>`}
 const two_=h=>S.h12?new Date(2024,0,1,h).toLocaleTimeString('en-US',{hour:'numeric'}).toLowerCase():String(h);
 function card(){if(!demo()&&!S.scr)return`<button class="wask" data-act="open" data-v="win:use">${orb('hour')}<span class="grow"><b>${t('Screen time')}</b><small>${t('It is switched off')}</small></span></button>`;const a=data().d[T()]?.a||{},l=Object.entries(a).sort((x,y)=>y[1]-x[1]).slice(0,3),max=l[0]?.[1]||1;
  return`<button class="wh" data-act="open" data-v="win:use"><h2>${t('Screen time')}</h2>${demo()?`<span class="mute small">${t('Sample')}</span>`:''}</button><p class="wus"><b>${dur(sum(a))}</b><span class="mute small">${t('today')}</span></p>${l.map(([k,x])=>`<div class="wup"><span class="cut">${esc(name(k))}</span><small class="mute">${dur(x)}</small><i class="wbar"><i style="width:${(x/max*100).toFixed(0)}%"></i></i></div>`).join('')}`}
 const acts={usv(e){v=e.dataset.v;day_='';show()},usgo(e){day_=shift(+e.dataset.n);if(day_>=T())day_='';show()},usday(e){v='day';day_=e.dataset.v==T()?'':e.dataset.v;show()},usclear(){const x=B;B={n:{},d:{},w:x.w};store();show();say(t('Screen time is cleared'),()=>{B=x;store();show()})}};
 return{view,add,acts,card,reread(){B=null;show()},get data(){return data()}}
})();
V.use=w=>Use.view(w);
