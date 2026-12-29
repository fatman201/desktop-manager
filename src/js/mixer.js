'use strict';
/* =====================================================================
   MIXER: the volume of each program, like the volume mixer of Windows.

   A hidden PowerShell asks the sound system of Windows (Core Audio) which
   programs use the default output, and sets their volume. Windows itself
   remembers it for each program. It runs only while the window is open.
   All sounds of one program count as one. A browser shows samples.
   ===================================================================== */
const Mixer=(()=>{
 const CA=String.raw`Add-Type -TypeDefinition ('using System;using System.Collections.Generic;using System.Diagnostics;using System.IO;using System.Runtime.InteropServices;using System.Text;
[ComImport,Guid(~BCDE0395-E52F-467C-8E3D-C4579291692E~)] class DmDevs{}
[ComImport,Guid(~A95664D2-9614-4F35-A746-DE8DB63617E6~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmEnum{[PreserveSig] int A(int f,int m,out IntPtr c);[PreserveSig] int Default(int f,int r,out IDmDev d);}
[ComImport,Guid(~D666063F-1587-4E43-81F1-B948E807363F~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmDev{[PreserveSig] int Activate(ref Guid i,int c,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)] out object o);[PreserveSig] int Store(int a,out IDmStore s);}
[StructLayout(LayoutKind.Sequential)] struct DmKey{public Guid F;public int P;}
[StructLayout(LayoutKind.Sequential)] struct DmVar{public ushort T,a,b,c;public IntPtr P,Q;}
[ComImport,Guid(~886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmStore{[PreserveSig] int Count(out int n);[PreserveSig] int At(int i,out DmKey k);[PreserveSig] int Value(ref DmKey k,out DmVar v);}
[ComImport,Guid(~77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmMan{[PreserveSig] int A(IntPtr g,int f,out IntPtr c);[PreserveSig] int B(IntPtr g,int f,out IntPtr v);[PreserveSig] int Sessions(out IDmSess e);}
[ComImport,Guid(~E2F5BB11-0570-40CA-ACDD-3AA01277DEE8~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmSess{[PreserveSig] int Count(out int n);[PreserveSig] int Get(int i,[MarshalAs(UnmanagedType.IUnknown)] out object s);}
[ComImport,Guid(~BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmCtl{[PreserveSig] int State(out int s);[PreserveSig] int A(out IntPtr n);[PreserveSig] int B(IntPtr n,IntPtr g);[PreserveSig] int C(out IntPtr n);[PreserveSig] int D(IntPtr n,IntPtr g);[PreserveSig] int E(out Guid g);[PreserveSig] int F(IntPtr a,IntPtr g);[PreserveSig] int G(IntPtr e);[PreserveSig] int H(IntPtr e);[PreserveSig] int I(out IntPtr s);[PreserveSig] int J(out IntPtr s);[PreserveSig] int Pid(out uint p);[PreserveSig] int System();}
[ComImport,Guid(~87CE5498-68D6-44E5-9215-6DA47EF883D8~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmVol{[PreserveSig] int Set(float v,ref Guid c);[PreserveSig] int Get(out float v);[PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m,ref Guid c);[PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);}
[ComImport,Guid(~5CDF2C82-841E-4546-9722-0CF74078229A~),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDmEnd{[PreserveSig] int A(IntPtr n);[PreserveSig] int B(IntPtr n);[PreserveSig] int C(out uint n);[PreserveSig] int D(float v,ref Guid c);[PreserveSig] int Set(float v,ref Guid c);[PreserveSig] int E(out float v);[PreserveSig] int Get(out float v);[PreserveSig] int F(uint n,float v,ref Guid c);[PreserveSig] int G(uint n,float v,ref Guid c);[PreserveSig] int H(uint n,out float v);[PreserveSig] int I(uint n,out float v);[PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m,ref Guid c);[PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);}
public static class DmMix{
[DllImport(~kernel32.dll~)] static extern IntPtr OpenProcess(uint a,bool i,uint p);
[DllImport(~kernel32.dll~,CharSet=CharSet.Unicode)] static extern bool QueryFullProcessImageNameW(IntPtr h,uint f,StringBuilder s,ref int n);
[DllImport(~kernel32.dll~)] static extern bool CloseHandle(IntPtr h);
[DllImport(~ole32.dll~)] static extern int PropVariantClear(ref DmVar v);
static readonly char U=(char)31,V=(char)30;static Guid Me=new Guid(~6f0c3a52-3d0e-4a3b-9a7e-2d51c0a7b516~);static Dictionary<uint,string[]> names=new Dictionary<uint,string[]>();
class S{public string K,N;public bool On;public IDmVol V;}
static void Ok(int r){if(r!=0)Marshal.ThrowExceptionForHR(r);}
static string Clean(string s){StringBuilder b=new StringBuilder();foreach(char c in s??~~)b.Append(char.IsControl(c)?(char)32:c);return b.ToString().Trim();}
static string[] Of(uint p){string[] r;if(names.TryGetValue(p,out r))return r;r=new string[]{~~,~~};IntPtr h=OpenProcess(0x1000,false,p);if(h!=IntPtr.Zero){try{StringBuilder b=new StringBuilder(1024);int n=1024;if(QueryFullProcessImageNameW(h,0,b,ref n)){r[0]=Clean(Path.GetFileNameWithoutExtension(b.ToString()));try{r[1]=Clean(FileVersionInfo.GetVersionInfo(b.ToString()).FileDescription);}catch(Exception){}}}finally{CloseHandle(h);}}if(r[0]!=~~){if(names.Count>200)names.Clear();names[p]=r;}return r;}
static IDmDev Dev(){IDmDev d;int r=((IDmEnum)new DmDevs()).Default(0,1,out d);if(r!=0||d==null)throw new Exception(~nosound~);return d;}
static object Act(IDmDev d,string g){Guid i=new Guid(g);object o;Ok(d.Activate(ref i,23,IntPtr.Zero,out o));return o;}
static string Name(IDmDev d){try{IDmStore s;Ok(d.Store(0,out s));DmKey k=new DmKey();k.F=new Guid(~a45c254e-df1c-4efd-8020-67d146a850e0~);k.P=14;DmVar v;Ok(s.Value(ref k,out v));string n=v.T==31?Marshal.PtrToStringUni(v.P):~~;PropVariantClear(ref v);return Clean(n);}catch(Exception){return ~~;}}
static List<S> All(IDmDev d){List<S> l=new List<S>();IDmSess e;Ok(((IDmMan)Act(d,~77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F~)).Sessions(out e));int n;Ok(e.Count(out n));
for(int i=0;i<n;i++){object o;if(e.Get(i,out o)!=0||o==null)continue;IDmCtl c=o as IDmCtl;IDmVol v=o as IDmVol;if(c==null||v==null)continue;int st;if(c.State(out st)!=0||st==2)continue;S s=new S();s.V=v;s.On=st==1;if(c.System()==0){s.K=~#sys~;s.N=~~;}else{uint p;c.Pid(out p);if(p==0)continue;string[] w=Of(p);if(w[0]==~~)continue;s.K=w[0].ToLowerInvariant();s.N=w[1]==~~?w[0]:w[1];}l.Add(s);}return l;}
public static string List(){IDmDev d=Dev();IDmEnd m=(IDmEnd)Act(d,~5CDF2C82-841E-4546-9722-0CF74078229A~);float v;bool q;Ok(m.Get(out v));Ok(m.GetMute(out q));StringBuilder o=new StringBuilder();o.Append(~#all~).Append(U).Append(Name(d)).Append(U).Append((int)Math.Round(v*100)).Append(U).Append(q?1:0).Append(U).Append(0);
Dictionary<string,int[]> g=new Dictionary<string,int[]>();Dictionary<string,string> t=new Dictionary<string,string>();List<string> k=new List<string>();
foreach(S s in All(d)){if(s.V.Get(out v)!=0||s.V.GetMute(out q)!=0)continue;int a=(int)Math.Round(v*100);int[] x;if(!g.TryGetValue(s.K,out x)){g[s.K]=new int[]{a,q?1:0,s.On?1:0};t[s.K]=s.N;k.Add(s.K);}else{if(a>x[0])x[0]=a;if(!q)x[1]=0;if(s.On)x[2]=1;}}
foreach(string z in k)o.Append(V).Append(z).Append(U).Append(t[z]).Append(U).Append(g[z][0]).Append(U).Append(g[z][1]).Append(U).Append(g[z][2]);return o.ToString();}
public static void Set(string k,int v,int q){IDmDev d=Dev();if(v>100)v=100;if(k==~#all~){IDmEnd m=(IDmEnd)Act(d,~5CDF2C82-841E-4546-9722-0CF74078229A~);if(v>=0)Ok(m.Set(v/100f,ref Me));if(q>=0)m.SetMute(q==1,ref Me);return;}
foreach(S s in All(d))if(s.K==k){if(v>=0)Ok(s.V.Set(v/100f,ref Me));if(q>=0)s.V.SetMute(q==1,ref Me);}}}' -replace '~',[string][char]34);
function Run($a){switch($a[1]){'list'{return [DmMix]::List()} 'set'{[DmMix]::Set($a[2],[int]$a[3],[int]$a[4]);return ''} default{throw 'unknown'}}};`;
 const demo=()=>!WinApp.on,win_=()=>S.wins.find(w=>w.app=='vol'),K=PC.kit;let p=null,L=null,e_='',busy=false,due=0,was=null,hold=0;
 const SAMPLE=()=>[['#all',S.lang=='hu'?'Hangszóró':'Speakers',60,0,0],['cs2','Counter-Strike 2',80,0,1],['discord','Discord',100,0,1],['spotify','Spotify',45,0,1],['chrome','Google Chrome',100,1,0],['#sys','',30,0,0]].map(mk);
 const mk=([k,n,v,q,on])=>({k,n,v:clamp(+v||0,0,100),q:+q==1,on:+on==1}),name=x=>x.k=='#all'?t('Everything'):x.k=='#sys'?t('Windows sounds'):x.n;
 async function load(){if(busy||down||Date.now()<hold)return;busy=true;const at=Date.now();try{let l;if(demo())l=was==true&&L||SAMPLE();else{p||=Psh(CA+PSH_LOOP,{idle:15000,share:true});l=(await p.ask('list',[],20000)).split('\x1e').map(r=>mk(r.split('\x1f')))}
   /* the programs keep their places while the window is open; new ones come last. An answer from before a change is old */
   if(at>=hold-900){const o=new Map((L||[]).map((x,i)=>[x.k,i])),r=x=>x.k=='#all'?-1:x.k=='#sys'?1e6:o.get(x.k)??1e3;L=l.map((x,i)=>[x,i]).sort((a,b)=>r(a[0])-r(b[0])||a[1]-b[1]).map(x=>x[0]);e_=''}}
  catch(e){e_=e.code=='nosound'||/nosound/.test(e.message)?'nosound':'err'}was=demo();busy=false;show()}
 /* only the values change while the same programs are there, so a slider in use is left alone */
 function show(){calm(()=>{const w=win_(),e=w&&els.get(w.id);if(!e)return;const rows=[...e.querySelectorAll('[data-mx]')];if(e_||!L||rows.length!=L.length||rows.some((r,i)=>r.dataset.mx!=L[i].k))return drawBody(w);L.forEach((x,i)=>put(rows[i],x))})}
 function put(r,x){const i=r.querySelector('input');if(+i.value!=x.v)i.value=x.v;i.style.setProperty('--f',x.v+'%');r.classList.toggle('off',x.q);r.querySelector('.mxv').textContent=x.q?t('Muted'):x.v+'%';const b=r.querySelector('button');b.setAttribute('aria-pressed',x.q);if(b.dataset.s!=x.q){b.dataset.s=x.q;b.innerHTML=ic(x.q?'mute':'vol')}const s=r.querySelector('small');if(s)s.textContent=sub(x)}
 const sub=x=>x.k=='#all'?x.n:x.on?t('Playing now'):t('Quiet now');
 let next=null,going=false;async function send(x,v,q){hold=Date.now()+900;if(demo())return;const k=x.k;next={...next?.k==k?next:{},k,...(v>=0?{v}:{}),...(q>=0?{q}:{})};if(going)return;going=true;while(next){const n=next;next=null;try{p||=Psh(CA+PSH_LOOP,{idle:15000,share:true});await p.ask('set',[n.k,n.v??-1,n.q??-1],15000)}catch(e){say(t('Windows could not do this.'));next=null}hold=Date.now()+900}going=false}
 const row=e=>{const r=e.closest('[data-mx]');return[r,L?.find(x=>x.k==r?.dataset.mx)]};
 function slide(e){const[r,x]=row(e);if(!x)return;x.v=+e.value;const un=x.q&&x.v>0;if(un)x.q=false;put(r,x);send(x,x.v,un?0:-1)}
 const acts={mxmute(e){const[r,x]=row(e);if(!x)return;x.q=!x.q;put(r,x);send(x,-1,x.q?1:0)},mxall(){for(const x of L||[])if(x.k!='#all'&&(x.v!=100||x.q)){x.v=100;x.q=false}show();many()},mxtry(){e_='';L=null;p?.stop();show();load()}};
 async function many(){hold=Date.now()+4000;if(!demo())for(const x of L.filter(x=>x.k!='#all'))try{await p.ask('set',[x.k,100,0],15000)}catch(e){}hold=Date.now()+300}
 const line=x=>`<div class="mxr${x.q?' off':''}${x.k=='#all'?' all':''}" data-mx="${esc(x.k)}">${x.k=='#all'?orb('vol'):orb(x.k=='#sys'?'gear':S.apps.find(a=>fold(a.n)==fold(x.n))?.i||guess(x.n,/^(cs2|.*game.*)$/.test(x.k)||S.gms.some(g=>g.on&&g.e==x.k)?'game':'app'),'',name(x),x.k=='#sys'?null:'e:'+x.k)}<div class="grow"><div class="szn"><b class="cut">${esc(name(x))}</b><span class="mxv">${x.q?t('Muted'):x.v+'%'}</span></div><span class="sk"><input type="range" data-mxs="${esc(x.k)}" min="0" max="100" step="1" value="${x.v}" style="--f:${x.v}%" aria-label="${esc(t('Volume')+': '+name(x))}"></span><small class="mute cut">${esc(sub(x))}</small></div><button class="ic" data-act="mxmute" data-s="${x.q}" aria-pressed="${x.q}" aria-label="${esc(t('Mute')+': '+name(x))}">${ic(x.q?'mute':'vol')}</button></div>`;
 function view(){if(!K.ready())return`<div class="sz">${watchAsk('vol','','','')}</div>`;if(was!==null&&was!=demo())L=null;
  const all=L?.filter(x=>x.k!='#all')||[];
  return`<div class="sz">${demo()?`<p class="demo small">${ic('info')}<span>${t('Sample. In the Windows app your own programs are here, and their volume really changes.')}</span></p>`:''}${e_?`<div class="szw">${orb('vol')}<h2>${t(e_=='nosound'?'No sound output':'Windows did not answer')}</h2><p class="mute">${t(e_=='nosound'?'Windows has no speaker or headphones to play on.':'The volumes could not be read.')}</p><button class="p" data-act="mxtry">${ic('restart')}<span>${t('Try again')}</span></button></div>`:!L?`<p class="empty mxe">${t('Opening…')}</p>`:`<div class="tml" data-scroll>${line(L[0])}<div class="mxl">${all.map(line).join('')}</div>${all.some(x=>x.k!='#sys')?'':`<p class="mute small mxn">${t('A program appears here once it has made a sound.')}</p>`}</div>`}<div class="szf"><button data-act="open" data-v="sys:sound">${ic('gear')}<span>${t('Sound settings')}</span></button><span class="grow"></span>${all.length?`<button data-act="mxall">${ic('undo')}<span>${t('All to 100%')}</span></button>`:''}</div></div>`}
 /* asked again every second, but only while it can be seen */
 function after(){if(!L&&!e_)load()}
 setInterval(()=>{const w=win_();if(w&&!w.min&&!document.hidden&&!S.locked&&K.ready()&&!e_&&(document.hasFocus()||Date.now()>due)){due=Date.now()+4000;load()}},1000);
 return{view,after,acts,slide,script:()=>PSH_BASE+CA+PSH_LOOP,get list(){return L}}
})();
V.vol=()=>Mixer.view();
