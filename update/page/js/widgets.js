'use strict';
/* =====================================================================
   WIDGETS: small cards on the desktop that can be dragged anywhere.

   wx    weather for one chosen city      note  one note, written in place
   pc    how busy the computer is         mus   what plays now
   cal   the month and what comes next
   tim   timers and the next alarm        scr   screen time today (js/time.js, js/watch.js)

   S.wgwx, S.wgpc, ... on or off      S.wgp    where the user put them
   S.wgwxl  a line under the clock    S.wcity  the city {n,a,la,lo}
   S.wgz    size, s or l, if not m    S.wgt    color, if not plain glass

   clk   the large clock and the weather line   dat  the date   imp  important tasks
   These three stand where the style puts them, in #widget. Once one of them is
   moved all three stay where they are (class mv) and are placed like the others.

   A place is kept as the distance from the nearest edges of the desktop,
   so a widget stays in its corner on a screen of another size. A widget
   that was never moved finds a free place by itself. Icons under a widget
   step aside and come back when it leaves (layout() in js/shell.js).

   The weather comes from Open-Meteo (no key, no account). Only the name
   typed in the search and the place of the chosen city are sent there.
   A browser shows made-up values and says so.
   ===================================================================== */
Object.assign(I,{cloud:'M7.500 18.500a4 4 0 0 1-.6-7.950 5.300 5.300 0 0 1 10.300-.9 4.450 4.450 0 0 1-.4 8.850z',widget:'M5 5h6v7.500H5zM13.500 5H19v4h-5.500zM13.500 11.500H19V19h-5.500zM5 15h6v4H5z'});
const Widgets=(()=>{
 const box=$('wgs'),KIND={clk:['Clock','clock'],dat:['Date','cal'],imp:['Important tasks','check'],wx:['Weather','cloud'],pc:['Computer monitor','pulse'],cal:['Calendar','cal'],note:['Note','note'],mus:['Music','music'],tim:['Timer','timer'],scr:['Screen time','hour']},ALL=Object.keys(KIND),PART=ALL.slice(0,3),CARDS=ALL.slice(3),SIZED=ALL.slice(2);
 const /* the clock and the date are on every screen, the others on one (js/screens.js) */
  each=k=>k=='clk'||k=='dat',no=(k,n=SCR)=>'no:'+k+n,on=k=>S['wg'+k]&&(each(k)?!S.scr[no(k)]:Screens.here('wg:'+k)),P_=k=>SCR&&each(k)?k+SCR:k,wg_=k=>S.wgp[P_(k)],wgs_=()=>SCR?!!S.scr['no:left'+SCR]:S.wgs,
  demo=()=>!WinApp.on,can=()=>WinApp.on&&WinApp.perm=='granted',shut=()=>document.hidden||S.locked,num=v=>v===null||v===''||!Number.isFinite(+v)?null:+v;
 const els_={},drawn={},el=k=>els_[k]||PART.includes(k)&&document.querySelector(`#widget>[data-wg=${k}]`)||undefined;
 /* true when the card was written again */
 const put_=(k,html)=>{if(drawn[k]===html)return false;drawn[k]=html;keep(el(k).firstElementChild,html);return true};

 /* ================= weather ================= */
 const NET=String.raw`try{[Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor 3072}catch{};
function Run($a){if($a[1] -ne 'get' -or $a[2] -notmatch '^https://(api|geocoding-api)\.open-meteo\.com/v1/'){throw 'unknown'};$w=New-Object Net.WebClient;try{$w.Encoding=[Text.Encoding]::UTF8;return ($w.DownloadString($a[2]) -replace '[\x00-\x1f]',' ')}finally{$w.Dispose()}};`;
 let net=null,wx=null,next=0,fails=0,busy=false;
 const ask_=async u=>{net||=Psh(NET+PSH_LOOP,{idle:20000,share:true});const r=parse(await net.ask('get',[u],25000));if(!r)throw Error('answer');return r};
 const spot=c=>c&&c.la+','+c.lo;
 /* code of the World Meteorological Organization: [sign, name] */
 const SKY=c=>c==0?['sun','Clear sky']:c==1?['sun','Mostly clear']:c==2?['part','Partly cloudy']:c==3?['cloud','Overcast']:c==45||c==48?['fog','Fog']:c==56||c==57||c==66||c==67?['rain','Freezing rain']:c>=51&&c<=55?['rain','Drizzle']:c>=61&&c<=65?['rain','Rain']:c>=71&&c<=77?['snow','Snow']:c>=80&&c<=82?['rain','Showers']:c==85||c==86?['snow','Snow showers']:c>=95?['storm','Thunderstorm']:['cloud','Cloudy'];
 const CL='<path class="c" d="M10 25a5.500 5.500 0 0 1-.7-10.950 7.200 7.200 0 0 1 14-1.200A6.100 6.100 0 0 1 22.700 25z"/>',CU='<path class="c" d="M10 20.500a5.500 5.500 0 0 1-.7-10.950 7.200 7.200 0 0 1 14-1.200 6.100 6.100 0 0 1-.6 12.150z"/>';
 const rays=(x,y,a,b)=>Array.from({length:8},(_,i)=>{const r=i*Math.PI/4,c=Math.cos(r),s=Math.sin(r);return`M${(x+c*a).toFixed(1)} ${(y+s*a).toFixed(1)}L${(x+c*b).toFixed(1)} ${(y+s*b).toFixed(1)}`}).join('');
 const moon=(x,y,k)=>`<path class="m" transform="translate(${x} ${y}) scale(${k})" d="M7.500 3.200A8.200 8.200 0 1 1-3.200-7.500 6.600 6.600 0 0 0 7.500 3.200z"/>`;
 function sky(kind,day=true){const p={sun:day?`<circle class="s" cx="16" cy="16" r="6"/><path class="r" d="${rays(16,16,9.2,12)}"/>`:moon(16,16,1.2),
  part:(day?`<circle class="s" cx="21" cy="11" r="5"/><path class="r" d="${rays(21,11,7.4,9.4)}"/>`:moon(21.5,11,.85))+'<g transform="translate(-1 2)">'+CL+'</g>',cloud:CL,
  fog:CU+'<path class="f" d="M7 24h18M10 28h12"/>',rain:CU+'<path class="d" d="M11 24l-1.200 3.500M16.500 24l-1.200 3.500M22 24l-1.200 3.500"/>',snow:CU+'<path class="n" d="M10.500 25h.01M16 27.500h.01M21.500 25h.01"/>',storm:CU+'<path class="b" d="M17 18.500l-4 6h3.200l-1.200 5 5-7h-3.300l1.800-4z"/>'}[kind];return`<svg class="wi" viewBox="0 0 32 32" aria-hidden="true">${p}</svg>`}
 const deg=n=>n==null?'–':(Math.round(n)<0?'−':'')+Math.abs(Math.round(n))+'°',pct=n=>n==null?'':Math.round(n)+'%';
 /* only numbers and dates are taken over from the answer */
 function read(r){const d=r.daily,c=r.current;if(!c||!Array.isArray(d?.time))return null;const now={t:num(c.temperature_2m),f:num(c.apparent_temperature),c:num(c.weather_code)??3,w:num(c.wind_speed_10m),day:c.is_day!=0};
  const days=d.time.slice(0,7).map((x,i)=>({d:/^\d{4}-\d\d-\d\d$/.test(x)?x:'',c:num(d.weather_code?.[i])??3,a:num(d.temperature_2m_max?.[i]),b:num(d.temperature_2m_min?.[i]),p:num(d.precipitation_probability_max?.[i])})).filter(x=>x.d);return now.t==null||!days.length?null:{now,days}}
 const SAMPLE=()=>({now:{t:4,f:1,c:2,w:11,day:true},days:[[2,6,-1,20],[61,5,1,75],[3,4,0,30],[71,1,-3,60],[0,2,-5,5],[1,3,-4,10]].map(([c,a,b,p],i)=>({d:T(i),c,a,b,p}))});
 const DEMO=()=>({n:'Budapest',a:S.lang=='hu'?'Magyarország':'Hungary',la:47.5,lo:19.04}),city=()=>S.wcity||(demo()?DEMO():null);
 /* the days that are over are left out of a saved answer */
 const fresh=()=>{if(demo())return SAMPLE();if(!wx)wx=parse(get('dm-wx'));if(!wx?.v||wx.k!=spot(S.wcity)||Date.now()-wx.at>432e5)return null;const days=wx.v.days.filter(d=>d.d>=T());return days.length?{now:wx.v.now,days}:null};
 async function load(){if(busy)return;busy=true;const c=S.wcity,k=spot(c);let got=false;
  try{const v=read(await ask_(`https://api.open-meteo.com/v1/forecast?latitude=${c.la}&longitude=${c.lo}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`));if(v){wx={k,at:Date.now(),v};put('dm-wx',JSON.stringify(wx));got=true}}catch(e){}
  busy=false;if(k!=spot(S.wcity)){next=0;return}fails=got?0:fails+1;next=Date.now()+(got?18e5:Math.min(18e5,[15e3,6e4,3e5][fails-1]||18e5));calm(drawDesk)}
 const wind=v=>t('{n} km/h',{n:Math.round(v)});
 function weather(){const c=city();if(!c)return`<button class="wask" data-act="wgcity">${sky('part')}<span class="grow"><b>${t('Weather')}</b><small>${t('Choose your city')}</small></span>${ic('right')}</button>`;const v=fresh();
  if(!v)return`<div class="wh"><h2 class="cut">${esc(c.n)}</h2></div><p class="empty">${fails>1?t('The weather could not be loaded. It tries again by itself.'):t('Loading the weather')}</p>`;
  const[k,n]=SKY(v.now.c),d=v.days[0];
  return`<div class="wnow"><div class="grow"><h2 class="cut">${esc(c.n)}</h2><b class="wt">${deg(v.now.t)}</b></div>${sky(k,v.now.day)}</div><p class="wd">${t(n)}<span class="mute">${t('Feels like {n}',{n:deg(v.now.f)})}</span></p><p class="ws mute small"><span>${deg(d.a)} / ${deg(d.b)}</span>${d.p==null?'':`<span>${t('Rain {n}',{n:pct(d.p)})}</span>`}${v.now.w==null?'':`<span>${t('Wind {n}',{n:wind(v.now.w)})}</span>`}</p>
  <div class="wdays">${v.days.slice(1,6).map(x=>{const[k,n]=SKY(x.c);return`<div role="img" aria-label="${esc(`${long(x.d,{weekday:'long'})}: ${t(n)}, ${deg(x.a)} / ${deg(x.b)}, ${t('Rain {n}',{n:pct(x.p)})}`)}"><small>${long(x.d,{weekday:'short'})}</small>${sky(k)}<b>${deg(x.a)}</b><span class="mute">${deg(x.b)}</span><small class="wp">${x.p>=10?pct(x.p):''}</small></div>`}).join('')}</div>${demo()?`<p class="mute small wn">${t('Sample. The Windows app shows the real weather.')}</p>`:Date.now()-wx.at>72e5?`<p class="mute small wn">${t('Updated: {n}',{n:clock(new Date(wx.at))})}</p>`:''}`}
 /* the line under the clock */
 function line(){const c=S.wgwxl&&city(),v=c&&fresh();if(!v)return'';const[k,n]=SKY(v.now.c),p=v.days[0].p;return`<button class="wxl" data-act="wgcity" aria-label="${esc(`${c.n}: ${deg(v.now.t)}, ${t(n)}`)}">${sky(k,v.now.day)}<b>${deg(v.now.t)}</b><span>${esc(c.n)}</span>${p==null?'':`<span>${t('Rain {n}',{n:pct(p)})}</span>`}</button>`}

 /* ---- choosing the city, in Settings ---- */
 let q='',hits_=[],qst='',qt=0;const SOME=[['Budapest','Budapest',47.5,19.04],['Debrecen','Hajdú-Bihar',47.53,21.63],['Szeged','Csongrád-Csanád',46.25,20.15],['Miskolc','Borsod-Abaúj-Zemplén',48.1,20.78],['Pécs','Baranya',46.07,18.23],['Győr','Győr-Moson-Sopron',47.68,17.63],['Nyíregyháza','Szabolcs-Szatmár-Bereg',47.96,21.72],['Kecskemét','Bács-Kiskun',46.91,19.69],['Székesfehérvár','Fejér',47.19,18.41],['Szombathely','Vas',47.23,16.62],['Wien','Österreich',48.21,16.37],['London','England',51.51,-.13]];
 const found=()=>`${hits_.map((c,i)=>`<button data-act="wgpick" data-n="${i}">${ic('globe')}<span class="cut">${esc(c.n)}</span><span class="mute small cut">${esc(c.a)}</span></button>`).join('')}${qst?`<p class="mute small">${t(qst)}</p>`:''}`;
 const cityRow=()=>`<p class="wcur">${ic('globe')}<b class="cut">${city()?esc(city().n):t('No city yet')}</b>${city()?.a?`<span class="mute small cut">${esc(city().a)}</span>`:''}</p><input data-wgq type="search" value="${esc(q)}" maxlength="60" placeholder="${t('Search for a city')}" aria-label="${t('Search for a city')}" autocomplete="off"><div class="wfound">${found()}</div>`;
 const showFound=()=>document.querySelectorAll('.wfound').forEach(e=>e.innerHTML=found());
 function seek(v){q=v;clearTimeout(qt);const s=q.trim();hits_=[];qst=s.length>1?'Searching':'';showFound();if(s.length<2)return;qt=setTimeout(async()=>{let l=[],bad='';
   if(demo())l=SOME.filter(c=>fold(c[0]).includes(fold(s))).map(([n,a,la,lo])=>({n,a,la,lo}));
   else if(!can())bad='Starting programs has to be allowed first.';
   else try{const r=await ask_(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(s)}&count=8&language=${S.lang}&format=json`);l=(Array.isArray(r.results)?r.results:[]).map(x=>place_({n:x.name,a:[x.admin1,x.country].filter(y=>y&&y!=x.name).join(', '),la:x.latitude,lo:x.longitude})).filter((c,i,l)=>c&&l.findIndex(o=>o&&o.n==c.n&&o.a==c.a)==i)}catch(e){bad='The search did not answer. Check the internet.'}
   if(s!=q.trim())return;hits_=l;qst=bad||(l.length?'':demo()?'Only a few sample cities are here. The Windows app finds every city.':'No such city. Check the spelling.');showFound()},demo()?120:450)}
 const place_=cityOf;

 /* ================= the computer ================= */
 /* Asks Windows itself (GetSystemTimes, pdh.dll) and not .NET's PerformanceCounter: that one needs the list of counter names, which is
    damaged on some computers. ~ stands for a double quote, which a command may not hold. */
 const STAT=String.raw`Add-Type -AssemblyName Microsoft.VisualBasic;$m=New-Object Microsoft.VisualBasic.Devices.ComputerInfo;
Add-Type -TypeDefinition ('using System;using System.Collections.Generic;using System.Runtime.InteropServices;
public static class DmStat{
[DllImport(~kernel32.dll~)] static extern bool GetSystemTimes(out long i,out long k,out long u);
[DllImport(~pdh.dll~,CharSet=CharSet.Unicode)] static extern uint PdhOpenQueryW(string s,IntPtr d,out IntPtr q);
[DllImport(~pdh.dll~,CharSet=CharSet.Unicode)] static extern uint PdhAddEnglishCounterW(IntPtr q,string p,IntPtr d,out IntPtr c);
[DllImport(~pdh.dll~)] static extern uint PdhCollectQueryData(IntPtr q);
[DllImport(~pdh.dll~)] static extern uint PdhGetFormattedCounterArrayW(IntPtr c,uint f,ref uint z,ref uint n,IntPtr b);
static long I,K,U;static IntPtr Q,C;static bool G;
public static void Init(){GetSystemTimes(out I,out K,out U);G=PdhOpenQueryW(null,IntPtr.Zero,out Q)==0&&PdhAddEnglishCounterW(Q,~\\GPU Engine(*)\\Utilization Percentage~,IntPtr.Zero,out C)==0;if(G)PdhCollectQueryData(Q);}
public static int Cpu(){long i,k,u;GetSystemTimes(out i,out k,out u);double t=(k-K)+(u-U),d=i-I;I=i;K=k;U=u;return t<=0?0:(int)Math.Round(Math.Max(0,Math.Min(100,100*(1-d/t))));}
public static string Gpu(){if(!G||PdhCollectQueryData(Q)!=0)return ~~;uint z=0,n=0;if(PdhGetFormattedCounterArrayW(C,0x200,ref z,ref n,IntPtr.Zero)!=0x800007D2)return ~~;IntPtr b=Marshal.AllocHGlobal((int)z);try{if(PdhGetFormattedCounterArrayW(C,0x200,ref z,ref n,b)!=0)return ~~;
Dictionary<string,double> s=new Dictionary<string,double>();double x=0;int w=IntPtr.Size==8?24:16,o=IntPtr.Size==8?16:8;
for(int j=0;j<n;j++){IntPtr p=new IntPtr(b.ToInt64()+j*w);if((uint)Marshal.ReadInt32(p,IntPtr.Size)>1)continue;double v=BitConverter.Int64BitsToDouble(Marshal.ReadInt64(p,o));string k=Marshal.PtrToStringUni(Marshal.ReadIntPtr(p));int e=k.IndexOf(~luid~);if(e>0)k=k.Substring(e);double y;s.TryGetValue(k,out y);y+=v;s[k]=y;if(y>x)x=y;}
return Math.Round(Math.Min(100,x)).ToString();}finally{Marshal.FreeHGlobal(b);}}}' -replace '~',[string][char]34);
[DmStat]::Init();
function Disk{(@([IO.DriveInfo]::GetDrives() | Where-Object {$_.DriveType -eq 'Fixed' -and $_.IsReady} | ForEach-Object {$_.Name.Substring(0,2)+[string]$_.AvailableFreeSpace+'/'+[string]$_.TotalSize}) -join ';')};
function Run($a){if($a[1] -ne 'stat'){throw 'unknown'};$x='';$d='';try{$x=[DmStat]::Gpu()}catch{};if($a[2]){try{$d=Disk}catch{}};$t=[double]$m.TotalPhysicalMemory;(@([string][DmStat]::Cpu(),[string]($t-$m.AvailablePhysicalMemory),[string]$t,$x,$d) -join $u)};`;
 let mon=null,st=null,due_=0,asking=false,bad_=0,disks=[],dat=0;const GB=2**30,gb=n=>(n/GB).toLocaleString(locale(),{maximumFractionDigits:n/GB<10?1:0});
 function fake(){const w=(v,a,b,s)=>clamp((v??(a+b)/2)+(Math.random()-.5)*s,a,b);disks=[{n:'C:',f:214*GB,t:931*GB},{n:'D:',f:1240*GB,t:1863*GB}];st={cpu:w(st?.cpu,6,46,14),gpu:w(st?.gpu,3,38,12),mt:32*GB,mu:w(st?.mu,11*GB,14*GB,.5*GB)};stats()}
 async function measure(){if(asking)return;if(demo())return fake();if(!can())return;asking=true;const full=Date.now()-dat>3e4;
  try{mon||=Psh(STAT+PSH_LOOP,{idle:9e4,share:true});const[c,mu,mt,g,d]=(await mon.ask('stat',[full?1:''],20000)).split('\x1f'),dec=v=>num(String(v).replace(',','.'));st={cpu:dec(c),mu:dec(mu),mt:dec(mt),gpu:dec(g)};bad_=0;if(full){dat=Date.now();disks=(d||'').split(';').map(x=>/^([A-Z]:)(\d+)\/(\d+)$/.exec(x)).filter(Boolean).map(x=>({n:x[1],f:+x[2],t:+x[3]})).filter(x=>x.t>0).slice(0,5)}}catch(e){if(++bad_>2)st=null}
  asking=false;if(on('pc'))stats()}
 const ring=(k,n)=>`<div class="wg1" data-g="${k}" role="img"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30"/><circle class="v" cx="36" cy="36" r="30" pathLength="100"/></svg><b>–</b><span>${t(n)}</span><small class="mute"></small></div>`;
 function stats(){const e=el('pc');if(!e)return;const gpu=!st||st.gpu!=null;
  put_('pc',`<button class="wh" data-act="wgtm" aria-label="${t('Computer monitor')}: ${t('Task Manager')}"><h2>${t('Computer')}</h2>${demo()?`<span class="mute small">${t('Sample')}</span>`:''}</button><div class="wgs3">${ring('cpu','Processor')}${ring('ram','Memory')}${gpu?ring('gpu','Graphics'):''}</div>${disks.map(d=>`<button class="wdk" data-act="szopen" data-v="use" data-d="${d.n}" aria-description="${t('What takes up the space?')}"><span>${d.n}</span><i><i></i></i><small></small></button>`).join('')}${bad_>2?`<p class="mute small wn">${t('Windows gave no values. It tries again by itself.')}</p>`:''}`);
  const g=(k,v,s='')=>{const r=e.querySelector(`[data-g=${k}]`);if(!r)return;const n=v==null?null:clamp(Math.round(v),0,100);r.classList.toggle('hot',n>=90);r.querySelector('.v').style.strokeDashoffset=100-(n||0);r.querySelector('b').textContent=n==null?'–':n+'%';r.querySelector('small').textContent=s;r.setAttribute('aria-label',`${r.querySelector('span').textContent}: ${n==null?'–':n+'%'} ${s}`)};
  g('cpu',st?.cpu);g('ram',st?.mt?st.mu/st.mt*100:null,st?.mt?`${gb(st.mu)} / ${gb(st.mt)} GB`:'');g('gpu',st?.gpu);
  for(const d of disks){const r=e.querySelector(`[data-d="${d.n}"]`);if(!r)continue;const u=(1-d.f/d.t)*100;r.classList.toggle('hot',u>=92);r.querySelector('i i').style.width=u+'%';r.querySelector('small').textContent=t('{n} free',{n:d.f>=1000*GB?(d.f/GB/1024).toLocaleString(locale(),{maximumFractionDigits:1})+' TB':gb(d.f)+' GB'})}}
 /* a window that fills the desktop hides the widget: then nothing is measured */
 const covered=()=>S.wins.some(w=>!w.min&&w.st=='max');

 /* ================= calendar, note, music ================= */
 let co=0;
 function calendar(){const n=new Date(),m=new Date(n.getFullYear(),n.getMonth()+co,1),y=m.getFullYear(),o=m.getMonth(),N=new Date(y,o+1,0).getDate(),lead=(m.getDay()+6)%7,E=evMap(iso(m),iso(new Date(y,o,N)));
  const days=Array.from({length:42},(_,i)=>{const d=i-lead+1;if(d<1||d>N)return'<span></span>';const k=iso(new Date(y,o,d)),l=[...(E[k]||[]).map(x=>evCol(x.v)),...S.tasks.filter(x=>x.d==k&&!x.done).map(()=>'')].slice(0,3);return`<button data-act="wgday" data-d="${k}" class="${k==T()?'today':''}" aria-label="${long(k,{weekday:'long',month:'long',day:'numeric'})}${l.length?', '+t('{n} entries',{n:(E[k]||[]).length+S.tasks.filter(x=>x.d==k&&!x.done).length}):''}">${d}<span>${l.map(c=>`<i ${c}></i>`).join('')}</span></button>`}).join('');
  const now=clockMin(),U=evMap(T(),T(14)),seen=new Set(),L=[];for(let i=0;i<=14&&L.length<3;i++){const d=T(i),a=(U[d]||[]).filter(x=>!seen.has(x.key)&&!(i==0&&x.v.a&&x.e==d&&Ev.mins(x.v.b)<now)).map(x=>{seen.add(x.key);return{s:x.d<d||!x.v.a?-1:Ev.mins(x.v.a),h:`<button class="wev" data-act="ev" data-ev="${x.key}" data-v="${x.key}"><i class="dot" ${evCol(x.v)}></i><span class="cut">${esc(x.v.t)}</span><small class="mute">${[dayName(d),x.v.a&&x.d==d?tm(x.v.a):''].filter(Boolean).join(' ')}</small></button>`}}),b=S.tasks.filter(x=>!x.done&&x.d==d).map(x=>({s:1441,h:`<button class="wev" data-act="open" data-v="win:tasks"><i class="dot"></i><span class="cut">${esc(x.t)}</span><small class="mute">${dayName(d)}</small></button>`}));L.push(...[...a,...b].sort((p,q)=>p.s-q.s).map(x=>x.h))}
  return`<div class="wh"><button class="wtt" data-act="wgcal" data-n="0"><h2>${m.toLocaleDateString(locale(),{month:'long',year:'numeric'})}</h2></button>${btn('wgcal','left',t('Previous month'),'data-n="-1"')}${btn('wgcal','right',t('Next month'),'data-n="1"')}</div><div class="wcal">${[0,1,2,3,4,5,6].map(i=>`<small>${new Date(2024,0,1+i).toLocaleDateString(locale(),{weekday:'narrow'})}</small>`).join('')}${days}</div>${L.slice(0,3).join('')||`<p class="mute small wn">${t('Nothing in the next two weeks.')}</p>`}`}
 const clockMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()},dayName=d=>d==T()?t('Today'):d==T(1)?t('Tomorrow'):long(d,{month:'short',day:'numeric'});

 const theNote=()=>S.notes.find(n=>n.id==S.wgn)||sorted()[0];
 function note(){const n=theNote(),e=el('note');if(!n){put_('note',`<button class="wask" data-act="wgnew">${orb('note')}<span class="grow"><b>${t('Note')}</b><small>${t('Write your first note')}</small></span></button>`);return}
  put_('note',`<div class="wh"><button class="wtt" data-act="wgnotes" aria-haspopup="menu" data-id="${n.id}"><h2 class="cut"></h2>${ic('down')}</button>${btn('wgnew','plus',t('New note'))}</div><textarea data-wgn="${n.id}" data-scroll placeholder="${t('Write here')}" aria-label="${t('Note')}"></textarea>`);
  const h=e.querySelector('h2'),a=e.querySelector('textarea'),x=noteName(n);if(h.textContent!=x)h.textContent=x;if(a.value!=n.body)a.value=n.body}
 function write(a){const n=find('notes',a.dataset.wgn);if(!n)return;S.wgn=n.id;n.body=a.value;n.at=Date.now();saveSoon();note();S.wins.filter(w=>w.app=='notes').forEach(drawBody)}

 /* the player at the side does the work; YouTube has to be seen while it plays, so its panel opens first */
 const yt=()=>S.mus=='yt',song=()=>{if(SCR)return Screens.state.song||null;if(yt()){const p=Yt.now;return p&&p.st!='err'?{n:p.n||t('Video'),a:p.a,play:p.st=='play'||p.st=='load',f:p.d?clamp((p.t+(p.st=='play'?(Date.now()-p.at)/1000:0))/p.d,0,1):0}:null}const p=Music.now;return p?{n:p.n,a:p.a,play:p.play,f:p.dur?clamp((p.pos+(p.play?Date.now()-p.at:0))/p.dur,0,1):0}:null};
 function music(){const x=song(),{sg}=Music.ui,mb=(v,i,n,c='')=>`<button class="ic ${c}" data-act="wgmus" data-v="${v}" aria-label="${t(n)}" aria-description="${t(n)}">${sg(i)}</button>`,name=yt()?'YouTube':'Spotify';
  if(!x)put_('mus',`<button class="wask" data-act="wgpanel">${orb('music')}<span class="grow"><b>${t('No music')}</b><small>${t('Open {n}',{n:name})}</small></span></button>`);
  else put_('mus',`<div class="wmu"><button class="wtt grow" data-act="wgpanel" aria-label="${esc(t('Open {n}',{n:name}))}"><span class="grow"><b class="cut">${esc(x.n)}</b><small class="cut mute">${esc(x.a||name)}</small></span></button><div class="ctl">${mb('prev','prev','Previous')}${mb('toggle',x.play?'pause':'play',x.play?'Pause':'Play','go')}${mb('next','next','Next')}</div></div><i class="wbar"><i></i></i>`);
  const b=el('mus').querySelector('.wbar i');if(b)b.style.width=(x.f*100).toFixed(1)+'%'}
 if(!SCR)Screens.hear('mus',v=>{v=='panel'?(Running.home(),panel()):acts.wgmus({dataset:{v}})});
 const panel=()=>{if(SCR)return Screens.send(0,'mus','panel');if(!Music.shown())Music.acts.spot()};

 /* ================= size and color ================= */
 let who='all';const COLS=['glass','accent',...Object.keys(ACC).filter(k=>k!='auto')],aim_=()=>who!='all'&&on(who)?[who]:SIZED,one=(l,f)=>{const v=new Set(l.map(f));return v.size==1?[...v][0]:''};
 const size=(l,z)=>{for(const k of l)z=='m'?delete S.wgz[k]:S.wgz[k]=z;save();refresh()},paintIt=(l,c)=>{for(const k of l)c=='glass'?delete S.wgt[k]:S.wgt[k]=c;save();refresh()};
 /* a colored card: as light as its white letters allow, whatever the hue */
 const tops={};function dress(e,k){const c=S.wgt[k],h=c&&(c=='accent'?hue_:ACC[c]),z=S.wgz[k]||'m',l=isLight();e.dataset.z=z;if(!c){delete e.dataset.col;return}
  if(tops[h]==null){let L=40;while(L>12&&1.05/(lum(toRgb(h,58,L))+.05)<7.6)L--;tops[h]=L}e.dataset.col=c;const s=(n,v)=>e.style.setProperty(n,v);s('--wh',h);s('--w1',l?`hsl(${h} 82% 90%/.93)`:`hsl(${h} 58% ${tops[h]}%/.92)`);s('--w2',l?`hsl(${h} 74% 82%/.93)`:`hsl(${h} 62% ${Math.round(tops[h]*.6)}%/.92)`)}
 function lookRow(){const l=SIZED.filter(on);if(!l.length)return`<p class="mute">${t('No widget is switched on.')}</p>`;if(who!='all'&&!on(who))who='all';const a=who=='all'?l:[who],z=one(a,k=>S.wgz[k]||'m'),c=one(a,k=>S.wgt[k]||'glass');
  return`<div class="seg" role="group" aria-label="${t('Widgets')}">${[['all','All of them'],...l.map(k=>[k,KIND[k][0]])].map(([k,n])=>`<button data-act="wgwho" data-v="${k}" aria-pressed="${k==who}">${t(n)}</button>`).join('')}</div><div class="seg" role="group" aria-label="${t('Size')}">${[['s','Small'],['m','Medium'],['l','Large']].map(([k,n])=>`<button data-act="wgsize" data-v="${k}" aria-pressed="${k==z}">${t(n)}</button>`).join('')}</div>
  <div class="accs">${COLS.map(k=>`<button data-act="wgcol" data-v="${k}" aria-pressed="${k==c}"><i style="background:${k=='glass'?'linear-gradient(135deg,var(--tile),var(--line))':k=='accent'?'var(--accent)':`hsl(${ACC[k]} 85% 56%)`}"></i>${t(k=='glass'?'Glass':k=='accent'?'Accent color':k[0].toUpperCase()+k.slice(1))}</button>`).join('')}</div>`}

 /* ================= on the desktop ================= */
 const DRAW={wx:()=>put_('wx',weather()),pc:stats,cal:()=>put_('cal',calendar()),note,mus:music,tim:()=>put_('tim',Tmr.card()),scr:()=>put_('scr',Use.card())};
 function ready(){for(const k of CARDS){if(!on(k)){if(els_[k]){sized.unobserve(els_[k]);els_[k].remove();delete els_[k];delete drawn[k];auto.delete(k)}continue}
   if(!els_[k]){const e=els_[k]=document.createElement('section');e.className='card wg w-'+k;e.dataset.wg=k;e.tabIndex=0;e.innerHTML='<div class="wgb"></div>';sized.observe(e)}const e=els_[k];if(e.parentNode!=box)box.append(e);e.setAttribute('aria-label',t(KIND[k][0]));dress(e,k);DRAW[k]()}}
 /* the clock, the date and the important tasks */
 function parts(){if(!PART.some(on))return'';const p=(k,c='')=>`class="${c}w-${k}" data-wg="${k}" tabindex="0" aria-label="${t(KIND[k][0])}"`,l=on('imp')?S.tasks.filter(x=>!x.done&&(x.p==2||x.d&&x.d<=T(3))).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9')||b.p-a.p):[];
  return`<div id="widget">${on('dat')?`<p ${p('dat','date ')}>${long(T(),{weekday:'long',month:'long',day:'numeric'})}</p>`:''}${on('clk')?`<div ${p('clk')}><div class="bigclock" data-clock="big">${bigClock()}</div>${line()}</div>`:''}${on('imp')?`<section ${p('imp','card ')}><div class="wgb"><h2>${t('Important')}</h2><div>${l.slice(0,5).map(x=>task(x)).join('')||none(t('Nothing urgent. Tasks that are high priority or due within three days show up here.'))}</div>${l.length>5?`<button data-act="open" data-v="win:tasks">${t('See {n} more',{n:l.length-5})}</button>`:''}</div></section>`:''}</div>`}
 let free_=false;const loose=()=>free_||PART.some(k=>on(k)&&wg_(k));
 /* what has a place of its own now, by its key */
 const mine=()=>{const m={...els_};if(loose())for(const k of PART){const e=on(k)&&el(k);if(e&&e.offsetWidth)m[k]=e}return m};
 /* the three leave the place of the style: each stays where it is seen */
 function loosen(){if(loose())return;const[aw,ah]=area(),o=$('desk').getBoundingClientRect();for(const k of PART){const e=on(k)&&el(k),r=e&&e.getBoundingClientRect();if(r?.width)auto.set(k,edge([r.left-o.left,r.top-o.top,r.width,r.height],aw,ah))}free_=true;draw()}
 /* the widgets of a narrow screen scroll together with the icons */
 function home(n){const i=$('icons');if(n){const w=i.querySelector('#widget');if(box.parentNode!=i||(w?w.nextSibling!=box:i.firstChild!=box))w?w.after(box):i.prepend(box)}else if(box.parentNode!=i.parentNode)i.after(box)}
 /* there a redraw of the icons takes the widgets out for a moment: whoever is writing a note goes on */
 const hold=()=>{const a=document.activeElement;if(!box.contains(a))return;const s=a.selectionStart,e=a.selectionEnd;return()=>{if(document.activeElement!=a&&a.isConnected){a.focus({preventScroll:true});if(s!=null)a.setSelectionRange(s,e)}}};
 /* a card that got taller or lower keeps its distance from the edge it belongs to */
 let grow=0;const sized=new ResizeObserver(()=>{if(!grow)grow=requestAnimationFrame(()=>{grow=0;if(!D&&!narrow())calm(drawDesk)})});

 /* a place that was never chosen: the first free one, from the top right corner down, then further left */
 let auto=new Map(),autoKey='',block=new Set();
 const hit_=(a,b,g=0)=>a[0]<b[0]+b[2]+g&&b[0]<a[0]+a[2]+g&&a[1]<b[1]+b[3]+g&&b[1]<a[1]+a[3]+g;
 const at=(p,w,h,aw,ah)=>[clamp(p.r?aw-w-p.x:p.x,0,aw-w),clamp(p.b?ah-h-p.y:p.y,0,ah-h),w,h];
 function arrange(sizes,aw,ah){const l=ALL.filter(k=>sizes[k]),K=Pics.keep(),key=[S.style,K,aw,ah,...PART.map(on),loose(),S.cksize,S.ckl,S.ckp,S.ckfont,S.icon,S.size,wgs_(),...l.map(k=>[k,!!wg_(k),...sizes[k]])].join();if(key==autoKey)return;autoKey=key;auto.clear();const free=l.filter(k=>!wg_(k));aside(wgs_());if(!free.length)return;
  let[m,bad]=solve(l,free,sizes,aw,ah);
  /* where the clock is in the way it moves to the left, if there it still has room */
  if(bad&&!wgs_()&&!loose()&&aw-SHIFT>660){aside(true);const[n,worse]=solve(l,free,sizes,aw,ah);if(worse<bad)m=n;else aside(false)}auto=m}
 const SHIFT=316;let left_=false;const aside=v=>{left_=v;$('desk').style.setProperty('--wr',v?SHIFT+'px':'0px')};
 function solve(l,free,sizes,aw,ah){const auto=new Map();let bad=0;const o=$('desk').getBoundingClientRect(),busy_=[];for(const e of $('icons').querySelectorAll('#widget>:not(.mv)')){const r=e.getBoundingClientRect();if(r.width)busy_.push([r.left-o.left,r.top-o.top,r.width,r.height])}
  const G=layout(deskKeys(),true),cells=Object.values(G.at).map(p=>[8+p.c*G.cw,8+p.r*G.ch,G.cw-8,G.ch-8]);layout(deskKeys());
  /* the moon of a picture theme stays free as long as there is room elsewhere; there the cards stand at the bottom */
  const K=Pics.keep(),free_at=K=>K?[[K[0]-o.left,K[1]-o.top,K[2],K[3]]]:[],pic_=free_at(K),also=free_at(Pics.keep('also')),low=l=>also.length&&l.includes(also[0]);const put=l.filter(wg_).map(k=>at(wg_(k),...sizes[k],aw,ah));
  for(const k of free){const[w,h]=sizes[k];let got=null;
   /* no room left: a touch over the edge first, then over icons, which step aside, and over the clock only at last */
   for(const[all,gap]of[...(also.length?[[[...busy_,...cells,...put,...pic_,...also],12]]:[]),...(K?[[[...busy_,...cells,...put,...pic_],12]]:[]),[[...busy_,...cells,...put],12],[[...busy_,...cells,...put],-10],[[...busy_,...put],12],[[...cells,...put],12],[put,12]]){for(let x=aw-w-16;x>=8&&!got;x-=16)for(let i=16;i<=ah-h-8;i+=8){const y=K?ah-h-i:i;if(low(all)&&i>ah/4)break;if(!all.some(b=>hit_([x,y,w,h],b,put.includes(b)?12:gap))){got=[x,y,w,h];break}}if(got)break;if(!low(all))bad++}
   got||=[Math.max(0,aw-w-16-put.length*24),Math.min(16+put.length*24,Math.max(0,ah-h)),w,h];put.push(got);auto.set(k,edge(got,aw,ah))}return[auto,bad]}
 const edge=([x,y,w,h],aw,ah)=>{const r=x+w/2>aw/2,b=y+h/2>ah/2;return{r,b,x:Math.round(r?aw-w-x:x),y:Math.round(b?ah-h-y:y)}};
 const rects=()=>{const[aw,ah]=area(),R={},M=mine();for(const k in M)if(wg_(k)||auto.get(k))R[k]=at(wg_(k)||auto.get(k),M[k].offsetWidth,M[k].offsetHeight,aw,ah);return R};
 const setAt=(e,x,y)=>{if(e.parentNode!=box){const a=e.parentNode.getBoundingClientRect(),b=$('desk').getBoundingClientRect();x-=a.left-b.left;y-=a.top-b.top}e.style.left=Math.round(x)+'px';e.style.top=Math.round(y)+'px'};
 /* draws all; says whether the icons have to make room in another way than before */
 function draw(){const n=narrow();ready();home(n);if(on('imp')&&el('imp'))dress(el('imp'),'imp');if(on('dat')&&el('dat'))el('dat').dataset.z=S.wgz.dat||'m';const was=[...block].join();block=new Set();if(n){for(const k in els_)els_[k].style.left=els_[k].style.top='';return was!=''}
  const L=loose();for(const k of PART)el(k)?.classList.toggle('mv',L);
  const[aw,ah]=area(),z={},M=mine();for(const k in M)z[k]=[M[k].offsetWidth,M[k].offsetHeight];if(!free_)arrange(z,aw,ah);const R=rects();for(const k in R)setAt(M[k],R[k][0],R[k][1]);
  /* icons keep away from the clock too where the style puts it */
  if(!L){const o=$('desk').getBoundingClientRect();for(const k of PART){const r=on(k)&&el(k)?.getBoundingClientRect();if(r?.width)R[k]=[r.left-o.left,r.top-o.top,r.width,r.height]}}
  const[cw,ch]=cell();for(const k in R)for(let c=Math.max(0,Math.floor((R[k][0]-8)/cw));8+c*cw<R[k][0]+R[k][2];c++)for(let r=Math.max(0,Math.floor((R[k][1]-8)/ch));8+r*ch<R[k][1]+R[k][3];r++)if(hit_([8+c*cw,8+r*ch,cw-8,ch-8],R[k],-10))block.add(c+','+r);
  return[...block].join()!=was}
 const keepAll=()=>{if(!SCR)S.wgs=left_;else if(left_)S.scr['no:left'+SCR]=1;for(const k in mine())if(!wg_(k)&&auto.get(k))S.wgp[P_(k)]=auto.get(k)};

 /* ---- dragging (js/main.js): the edges of the desktop and of the other widgets pull a little ---- */
 function lift(k){if(PART.includes(k))loosen();const R=rects();return{k,r:R[k],o:Object.keys(R).filter(x=>x!=k).map(x=>R[x])}}
 function move(d,dx,dy){if(!d.w.r)return;d.e=el(d.w.k)||d.e;const[aw,ah]=area(),[x0,y0,w,h]=d.w.r,o=d.w.o,G=12,near=(v,l)=>{let b=v,q=9;for(const c of l)if(Math.abs(c-v)<q){q=Math.abs(c-v);b=c}return b};
  const x=near(x0+dx,[16,aw-w-16,(aw-w)/2,...o.flatMap(r=>[r[0],r[0]+r[2]-w,r[0]+r[2]+G,r[0]-w-G])]),y=near(y0+dy,[16,ah-h-16,...o.flatMap(r=>[r[1],r[1]+r[3]-h,r[1]+r[3]+G,r[1]-h-G])]);
  d.at=[clamp(x,0,aw-w),clamp(y,0,ah-h),w,h];setAt(d.e,d.at[0],d.at[1]);Glass.soon(true)}
 function place(k,r){keepAll();const[aw,ah]=area();S.wgp[P_(k)]=edge(r,aw,ah);free_=false;save();drawDesk()}
 const land=(d,ok)=>{if(ok&&d.at)place(d.w.k,d.at);else{free_=false;autoKey='';drawDesk()}};
 function nudge(k,dx,dy){if(PART.includes(k))loosen();const r=rects()[k],[aw,ah]=area();if(!r)free_=false;else place(k,[clamp(r[0]+dx*16,0,aw-r[2]),clamp(r[1]+dy*16,0,ah-r[3]),r[2],r[3]])}
 /* off: the clock goes from this screen only. On: what stood on another screen comes here */
 const flip=(k,v)=>{if(!v&&each(k)&&Screens.count){S.scr[no(k)]=1;save();return refresh()}delete S.scr[no(k)];if(v&&!each(k))Screens.bring('wg:'+k);set('wg'+k,v)};
 const tidy=()=>{const was=S.wgp,old=S.wgs,far=S.scr;S.wgp={...was};S.scr={...far};for(const k of ALL)if(on(k))delete S.wgp[P_(k)];if(SCR)delete S.scr['no:left'+SCR];else S.wgs=false;autoKey='';save();refresh();say(t('The widgets are back in order'),()=>{S.wgp=was;S.wgs=old;S.scr=far;autoKey='';save();refresh()})};
 const settings=()=>openWin('settings',{cat:'wid'}),list=()=>[...ALL.map(k=>({n:t(KIND[k][0]),on:on(k),f:()=>flip(k,!on(k))})),'-',{n:t('Widget settings'),i:'tune',f:settings}];
 /* back to where the style puts them */
 const settle=()=>{for(const k of PART)delete S.wgp[P_(k)]};
 /* let go over this screen, taken from another one. r: where, [x,y] of the card there; w, h: how large it was */
 function arrive(k,x,y,w,h,from){if(!KIND[k])return;if(PART.includes(k)&&!on(k))loosen();const[aw,ah]=area(),was={...S.wgp},far={...S.scr};
  if(each(k)){delete S.scr[no(k)];S.scr[no(k,from)]=1;S['wg'+k]=true}else Screens.bring('wg:'+k);const r=rects();
  if(PART.includes(k))for(const q of PART)if(q!=k&&r[q]&&!wg_(q))S.wgp[P_(q)]=edge(r[q],aw,ah);
  S.wgp[P_(k)]=edge([clamp(x,0,Math.max(0,aw-w)),clamp(y,0,Math.max(0,ah-h)),w,h],aw,ah);free_=false;autoKey='';save();refresh();
  say(t('{n} is on this screen now',{n:t(KIND[k][0])}),()=>{S.wgp=was;S.scr=far;autoKey='';save();refresh()})}
 const menuOf=k=>[...(k=='clk'||k=='dat'?[{n:t('Clock settings'),i:'clock',f:()=>openWin('settings',{cat:'clock'})}]:k=='imp'?[{n:t('Open tasks'),i:'check',f:()=>openWin('tasks')}]:k=='wx'?[{n:t('Change city'),i:'globe',f:settings}]:k=='pc'?[{n:t('Task Manager'),i:'pulse',f:()=>openKey('sys:taskmgr')}]:k=='cal'?[{n:t('Open calendar'),i:'cal',f:()=>calGo(T())}]:k=='note'?[{n:t('Open notes'),i:'note',f:openNote}]:k=='tim'?[{n:t('New alarm'),i:'bell',f:()=>Tmr.acts.aledit({dataset:{}})},{n:t('Open timer'),i:'timer',f:()=>Tmr.open('t')}]:k=='scr'?[{n:t('Open screen time'),i:'hour',f:()=>openWin('use')}]:[{n:t('Music panel'),i:'music',f:panel}]),'-',{n:t('Hide widget'),i:'x',f:()=>{flip(k,false);say(t('You can bring it back in Settings, under Widgets.'),()=>flip(k,true))}},...(k=='clk'?[]:['s','m','l']).map((z,i)=>({n:t(['Small','Medium','Large'][i]),on:(S.wgz[k]||'m')==z,f:()=>size([k],z)})),!SIZED.includes(k)?null:{n:t('Color'),i:'image',f(){who=k;settings();const w=S.wins.find(w=>w.app=='settings');flash(w,{n:'Size and color'})}},'-',{n:t('Lock the widgets in place'),on:S.wglock,f:()=>set('wglock',!S.wglock)},{n:t('Arrange widgets'),i:'grid',dis:narrow(),f:tidy},{n:t('Widget settings'),i:'tune',f:settings}];
 function openNote(){const n=theNote();if(n)S.cur=n.id;openWin('notes');S.wins.filter(w=>w.app=='notes').forEach(drawBody)}

 /* ---- once a second: values that change by themselves ---- */
 let day_='',min_='';
 setInterval(()=>{if(shut())return;const now=Date.now(),c=city();
  if((on('wx')||S.wgwxl||S.wauto=='wx')&&S.wcity&&can()&&now>=next&&!busy&&!Game.low)load();
  if(on('pc')&&now>=due_&&!D&&!covered()&&!Game.low){due_=now+(document.hasFocus()?2000:4000);measure()}
  if(on('mus')&&el('mus')&&!down)music();
  const m=clock();if(m!=min_){min_=m;if(on('cal')&&el('cal')&&!down)put_('cal',calendar());if(on('wx')&&el('wx')&&!down)DRAW.wx()}},1000);
 /* the clock has another width once its letters have arrived */
 document.fonts?.addEventListener('loadingdone',()=>{if(!D){autoKey='';calm(drawDesk)}});
 document.addEventListener('input',e=>{const d=e.target.dataset;if(d?.wgq!=null)seek(e.target.value);else if(d?.wgn!=null)write(e.target)});

 const acts={wgwho(e){who=e.dataset.v;S.wins.filter(w=>w.app=='settings').forEach(drawBody)},wgsize:e=>size(aim_(),e.dataset.v),wgcol:e=>paintIt(aim_(),e.dataset.v),wgcity:settings,wgset:()=>{closePanels();settings()},wgtidy:tidy,wgpick(e){const c=hits_[+e.dataset.n];if(!c)return;S.wcity=c;q='';hits_=[];qst='';next=0;fails=0;save();refresh();say(t('Weather: {n}',{n:c.n}))},
  wgtm:()=>openKey('sys:taskmgr'),wgcal(e){const n=+e.dataset.n;co=n?co+n:0;DRAW.cal();Glass.soon()},wgday:e=>calGo(e.dataset.d),
  wgnotes(e){const r=e.getBoundingClientRect(),n=theNote();menu(r.left,r.bottom+4,[...sorted().slice(0,10).map(x=>({n:noteName(x),on:x==n,f:()=>{S.wgn=x.id;save();note()}})),'-',{n:t('Open notes'),i:'note',f:openNote}])},
  wgnew(){const n={id:uid(),title:'',body:'',pin:false,at:Date.now()};S.notes.push(n);S.wgn=n.id;save();refresh();el('note')?.querySelector('textarea')?.focus()},
  wgpanel:panel,wgmus(e){const v=e.dataset.v;if(SCR)return Screens.send(0,'mus',v);if(yt()){panel();Yt.acts['yt'+v]()}else Music.acts['sp'+v]();music()}};
 return{lookRow,parts,settle,song,arrive,pause(){mon?.stop()},redo(k){if(on(k)&&el(k))DRAW[k]()},sky(){const v=city()&&fresh();return v?{k:SKY(v.now.c)[0],day:v.now.day}:null},draw,hold,line,acts,cityRow,menuOf,list,lift,move,land,nudge,get cover(){return block},get script(){return{NET:PSH_BASE+NET+PSH_LOOP,STAT:PSH_BASE+STAT+PSH_LOOP}}}
})();
