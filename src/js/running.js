'use strict';
/* =====================================================================
   RUNNING: the open windows of Windows programs, on this page's taskbar.

   Works only in the Windows app, after starting programs was allowed.
   One small PowerShell process runs next to the page. Once a second it
   asks Windows for the open windows (the same ones Alt+Tab shows) and
   writes the list when it changed. It also asks Windows for one shortcut
   (Ctrl+Tab, or what Settings says) that works in every program and opens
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
 const CS=`using System;using System.Text;using System.Diagnostics;using System.Collections.Generic;using System.Runtime.InteropServices;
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
StringBuilder c=new StringBuilder(80);GetClassNameW(h,c,80);string z=c.ToString();if(z==~Progman~||z==~WorkerW~||z==~Shell_TrayWnd~)return true;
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
static uint loop;static bool got;static IntPtr home;static System.Threading.AutoResetEvent done=new System.Threading.AutoResetEvent(false);
static void Tell(string s){Console.Out.WriteLine(s);Console.Out.Flush();}
static bool Held(){Msg g;PeekMessageW(out g,IntPtr.Zero,0,0,0);return GetKeyState(0x11)<0;}
static void Pressed(int d){IntPtr f=GetForegroundWindow();Tell(~K~+d+~ ~+f.ToInt64());Stopwatch w=Stopwatch.StartNew();bool up=false;Msg g;
while(Held()&&w.ElapsedMilliseconds<60000){if(PeekMessageW(out g,IntPtr.Zero,0x312,0x312,1))Tell(~K~+g.w.ToInt64()+~ ~+f.ToInt64());
if(!up&&w.ElapsedMilliseconds>130){up=true;if(home!=IntPtr.Zero&&!Front(home))Raise(home);Tell(~H~);}System.Threading.Thread.Sleep(12);}Tell(~U~);}
static void Keys(){Msg g;PeekMessageW(out g,IntPtr.Zero,0,0,0);loop=GetCurrentThreadId();done.Set();
while(GetMessageW(out g,IntPtr.Zero,0,0)>0){if(g.m==0x8001){UnregisterHotKey(IntPtr.Zero,1);UnregisterHotKey(IntPtr.Zero,2);int k=g.w.ToInt32();uint v=k==2?0xE2u:k==3?0x70u:9u;got=k==0||RegisterHotKey(IntPtr.Zero,1,0x4002,v);if(k!=0&&got)RegisterHotKey(IntPtr.Zero,2,0x4006,v);done.Set();}else if(g.m==0x312)Pressed(g.w.ToInt32());}}
static bool Hot(int k,IntPtr h){home=h;if(loop==0){if(k==0)return true;System.Threading.Thread t=new System.Threading.Thread(Keys);t.IsBackground=true;t.Start();if(!done.WaitOne(3000))return false;}
got=false;done.Reset();return PostThreadMessageW(loop,0x8001,new IntPtr(k),IntPtr.Zero)&&done.WaitOne(3000)&&got;}
public static string Act(string line){string[] a=line.Split((char)32);long v;if(a.Length!=3||!long.TryParse(a[1],out v))return ~~;IntPtr h=new IntPtr(v);bool ok=IsWindow(h);
if(a[0].Length==2&&a[0][0]==(char)107)return ~A~+a[2]+(Hot(a[0][1]-48,h)?~ 1~:~ 0~);
if(ok&&a[0]==~f~)return ~A~+a[2]+~ 1 ~+Raise(h);
else if(ok&&a[0]==~v~){Quiet(h);ok=Seen(h);}
else if(ok&&a[0]==~q~)Quiet(h);
else if(ok&&a[0]==~m~)ShowWindowAsync(h,6);
else if(ok&&a[0]==~c~)PostMessage(h,0x10,IntPtr.Zero,IntPtr.Zero);
return ~A~+a[2]+(ok?~ 1~:~ 0~);}
}`;
 const script=()=>`$ErrorActionPreference='Stop';try{[Console]::OutputEncoding=New-Object Text.UTF8Encoding $false}catch{};Add-Type -TypeDefinition ('${CS.replace(/\n/g,' ')}' -replace '~',[string][char]34);$r=New-Object IO.StreamReader([Console]::OpenStandardInput());$t=$r.ReadLineAsync();$o='-';while($true){$n=[DmWin]::List();if($n -cne $o){$o=$n;[Console]::Out.WriteLine('W'+$n);[Console]::Out.Flush()};if($t.Wait(1000)){$c=$t.Result;if($null -eq $c){break};[Console]::Out.WriteLine([DmWin]::Act($c));[Console]::Out.Flush();$t=$r.ReadLineAsync();Start-Sleep -Milliseconds 150}}`;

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
  if(line[0]=='A'){const[,id,ok,n]=/^A(\d+) ([01])(?: (\d))?/.exec(line)||[];if(n)raised=(raised+n).slice(-12);wait.get(+id)?.(ok=='1');wait.delete(+id);return}
  /* the shortcut that works in every program: K pressed (forward or back, and who is in front), H this window is in front now, U Ctrl was let go */
  if(line[0]=='K'){const[,k,f]=/^K([12]) (-?\d+)$/.exec(line)||[];if(k)Switch.open(k=='2'?-1:1,'far','',f==mine?'':f);return}if(line[0]=='H')return Switch.show();if(line[0]=='U')return Switch.end();
  if(line[0]!='W')return;if(state!='on'){state='on';setTimeout(()=>calm(refresh))}
  list=line.slice(1).split('\x1e').filter(Boolean).map(r=>{const[id,e,desc,min,fg,...n]=r.split('\x1f');return{id,exe:e||'',desc:desc||'',min:min=='1',fg:fg=='1',title:n.join(' ')}}).filter(w=>/^h?-?\d+$/.test(w.id)&&!HIDE.test(w.exe));
  /* this app's own window does not belong on its own taskbar */
  const me=list.find(w=>w.title==document.title)||(document.hasFocus()?list.find(w=>w.fg&&/claude/i.test(w.exe)&&w.title!='Claude'):null);if(me)mine=me.id;{const f=list.find(w=>w.fg);if(f&&f.id!=mine)Switch.touch('x:'+f.id)}
  const gs=groups();if(known)added=gs.findLast(g=>!known.has(g.key))?.key||added;known=new Set(gs.map(g=>g.key));const s=gs.map(g=>g.key+g.n+g.w.map(w=>w.id+w.title+w.min)).join('|');if(s!=sig){sig=s;show()}}
 /* asks for the shortcut, or gives it back: not while locked or in a game */
 const HOT={tab:1,lt:2,f1:3,off:0};let hot='0|',hotno='';
 async function keys(){if(!proc||way!=1||state!='on'||!mine)return;const k=S.locked||Game.on?0:HOT[S.hot]||0,p=proc,now=k+'|'+(k?mine:'');if(now==hot)return;hot=now;const ok=await tell('k'+k,mine);if(proc!=p||!k)return;
  if(ok)hotno='';else if(hotno!=S.hot){hotno=S.hot;toast(t('{k} already belongs to another program. Choose another one in Settings.',{k:hotName()}),{title:t('Switch window'),kind:'run',acts:[{n:t('Settings'),p:1,f:()=>openWin('settings',{cat:'keys'})}]})}}
 const hotName=()=>({tab:'Ctrl+Tab',lt:'Ctrl+Í',f1:'Ctrl+F1'})[S.hot]||'';setInterval(keys,1000);
 let known=null,added='',raised='';const draw=()=>{drawBar();drawStart(true);if(added){$('bar').querySelector(`.run [data-v="${CSS.escape(added)}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'});added=''}},show=()=>calm(draw);
 function groups(){const m=new Map();for(const w of list)if(w.id!=mine){const x=dress(w);m.has(x.key)?m.get(x.key).w.push(x):m.set(x.key,{key:x.key,n:x.n,i:x.i,w:[x]})}return[...m.values()]}
 function kill(){const p=proc;proc=null;hot='0|';Switch.end(true);clearTimeout(guard);if(p){p.stdin?.end?.()?.catch?.(()=>{});p.kill?.()?.catch?.(()=>{})}}
 function stop(){kill();list=[];sig='';if(state!='fail')state='off'}
 /* called when the setting or the permission changes */
 function sync(desk,perm){d=desk||d;const on=!!d&&S.runbar&&perm=='granted';if(!on){if(proc||list.length){stop();show()}return}if(!proc&&state!='fail'&&!later)start()}
 let later=0;
 function start(){state='wait';let buf='',err='',seen=0;const w=way;let p;
  /* one way did not work: the second one, then three tries of that, then say why */
  const end=m=>{if(proc!=p)return;kill();list=[];sig='';
   m=(err.trim()||m).replace(/\s+/g,' ').slice(0,400);const quick=!seen||Date.now()-seen<8000;if(!quick)fails=0;else why=(why&&w==2&&!why.includes('2: ')?why+' | ':w==2&&why?why.split(' | ')[0]+' | ':'')+w+': '+m;
   if(quick&&w==1&&(!seen||++fails>1)){way=2;fails=0}else if(quick&&w==2)fails++;
   if(fails>=3){state='fail';show();refresh();if(!told){told=true;toast(t('The open programs could not be listed.')+' '+why.slice(0,160),{title:t('Open programs on the taskbar'),kind:'run',stay:true,acts:[{n:t('Settings'),p:1,f:()=>openWin('settings',{cat:'desk'})}]})}return}
   state='wait';clearTimeout(later);later=setTimeout(()=>{later=0;if(!proc)sync(null,WinApp.perm)},1500*fails+100);show()};
  try{p=d.childProcess.spawn('powershell.exe',['-NoProfile','-NonInteractive',...(w==1?['-InputFormat','None']:[]),'-Command',w==1?script():plain()])}catch(e){proc=p=null;return end(String(e.message||e))}proc=p;
  p.stdout?.on('data',s=>{if(proc!=p)return;buf+=s;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).replace(/^\uFEFF|\r$/g,'');buf=buf.slice(i+1);if(l[0]=='W'){seen||=Date.now();clearTimeout(guard)}read(l)}});
  p.stderr?.on('data',s=>{if(err.length<2000)err+=s});
  p.on('exit',c=>setTimeout(()=>end('PowerShell, '+c),50));p.on('error',e=>end(String(e?.message||e)));guard=setTimeout(()=>end(t('No answer in {n} seconds',{n:25})),25000)}
 /* resolves true when Windows did it, false when the window is gone or nobody answered */
 const tell=(c,id)=>new Promise(ok=>{if(/^h\d+$/.test(id))return d.childProcess.exec(act1(c,id.slice(1)),{timeout:15000}).then(r=>ok(r.code===0),()=>ok(false));
  if(!proc?.stdin||!/^-?\d+$/.test(id))return ok(false);const n=++seq;wait.set(n,ok);setTimeout(()=>{if(wait.delete(n))ok(false)},3000);proc.stdin.write(`${c} ${id} ${n}\n`)?.catch?.(()=>{if(wait.delete(n))ok(false)})});
 const nap=ms=>new Promise(r=>setTimeout(r,ms));
 async function front(id){const used=lastUse;closePanels();if(S.top&&WinApp.bare)await WinApp.aside();
  if(!await tell('f',id))return say(t('This window could not be opened. It may be closed already.'));
  await nap(900);if(lastUse!=used)return;if(document.hasFocus()&&WinApp.bare&&!S.top){await tell('f',id);await nap(700);if(lastUse==used&&document.hasFocus()&&!document.hidden&&!await Running.seen(id)){await WinApp.away();await tell('f',id)}}
  if(lastUse==used&&!/^h/.test(id))tell('q',id)}
 const act=async(c,id)=>{if(!await tell(c,id))say(t('Windows could not do this.'))};
 /* what a click and a right click on a button do */
 function press(key,r){const g=groups().find(g=>g.key==key);if(!g)return;g.w.length==1?front(g.w[0].id):choose(r,g)}
 /* the list of windows opens next to the taskbar, not over it */
 function choose(r,g){menu(r.left,r.top,g.w.map(w=>({n:w.title,i:g.i,f:()=>front(w.id)})));const b=$('bar').getBoundingClientRect(),m=$('menu'),z=m.getBoundingClientRect(),s=side(),c=(v,q)=>Math.max(8,Math.min(v,q-8));
  if(s=='bottom')m.style.top=c(b.top-z.height-8,innerHeight-z.height)+'px';else if(s=='top')m.style.top=b.bottom+8+'px';else m.style.left=c(s=='left'?b.right+8:b.left-z.width-8,innerWidth-z.width)+'px'}
 function items(key){const g=groups().find(g=>g.key==key);if(!g)return null;const one=g.w.length==1;
  return[...(one?[{n:t('Bring to front'),i:'max',f:()=>front(g.w[0].id)},{n:t('Minimize'),i:'min',dis:g.w[0].min,f:()=>act('m',g.w[0].id)}]:g.w.map(w=>({n:w.title,i:g.i,f:()=>front(w.id)}))),'-',{n:t('Volume by program'),i:'vol',f:()=>openWin('vol')},{n:t(one?'Close window':'Close all windows'),i:'x',f:()=>g.w.forEach(w=>act('c',w.id))}]}
 const html=()=>groups().map(g=>`<button data-act="ext" data-v="${esc(g.key)}" class="${g.w.every(w=>w.min)?'min':''}" aria-label="${esc(g.n)}${g.w.length>1?', '+g.w.length:''}">${orb(g.i,g.w.length>1?`<b class="num">${g.w.length}</b>`:'',g.n)}</button>`).join('');
 return{sync,front,keys,home:()=>mine?tell('f',mine):Promise.resolve(false),get hot(){return hot},seen:id=>/^-?\d+$/.test(id)?tell('v',id):Promise.resolve(false),quiet:id=>/^-?\d+$/.test(id)?tell('q',id):Promise.resolve(false),low:()=>mine?tell('m',mine):Promise.resolve(false),raise:id=>tell('f',id),small:id=>tell('m',id),raw:()=>state=='on'?list.filter(w=>w.id!=mine&&w.title!=document.title):[],press,items,html,groups,script,plain,get state(){return state},get way(){return way},get why(){return why},retry(){fails=0;way=1;why='';told=false;clearTimeout(later);later=0;state='off';stop();sync(null,WinApp.perm);refresh()},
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
