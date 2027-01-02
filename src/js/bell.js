'use strict';
/* =====================================================================
   Bell: the notifications of Windows programs, shown by this app.

   A hidden helper reads the list of notifications that Windows keeps
   (UserNotificationListener) and tells about new ones. While this app is
   in front they come up on the page; over other programs the helper draws
   the same card (a picture made by js/skin.js) above everything.
   The bubble of Windows is see-through while this app runs (moved away it
   would not come back by itself). Nothing is changed for good: no setting of Windows is touched, the list of Windows
   keeps everything, and without this app the bubbles are back.
   In a game or with "Do not disturb" they are only collected.

   S.ntwin: on or off. The texts stay on this computer under a key of its
   own, dm-bell, and do not go into a backup file.
   ===================================================================== */
const Bell=(()=>{
 const CS=String.raw`using System;using System.IO;using System.Text;using System.Drawing;using System.Drawing.Drawing2D;using System.Drawing.Imaging;using System.Windows.Forms;using System.Diagnostics;using System.Collections.Generic;using System.Runtime.InteropServices;using System.Threading;using System.Threading.Tasks;
public class DmCard:Form{
[DllImport(~user32.dll~)] static extern bool UpdateLayeredWindow(IntPtr h,IntPtr d,ref Point p,ref Size z,IntPtr s,ref Point o,int c,ref int b,int f);
[DllImport(~user32.dll~)] static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);
[DllImport(~gdi32.dll~)] static extern IntPtr CreateCompatibleDC(IntPtr d);
[DllImport(~gdi32.dll~)] static extern IntPtr SelectObject(IntPtr d,IntPtr o);
[DllImport(~gdi32.dll~)] static extern bool DeleteObject(IntPtr o);
[DllImport(~gdi32.dll~)] static extern bool DeleteDC(IntPtr d);
public string Id;public Bitmap A,B;public Rectangle X,Body;public float Y,From,To,Op;public long T0,Time;public bool Out,Hot,Over;
public DmCard(){FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;AutoScaleMode=AutoScaleMode.None;}
protected override bool ShowWithoutActivation{get{return true;}}
protected override CreateParams CreateParams{get{CreateParams q=base.CreateParams;q.ExStyle|=0x08080088;return q;}}
public void Send(int right){Bitmap m=Hot?B:A;float s=Out||Screen.AllScreens.Length>1?0:(1-Op)*(1-Op)*60;Point p=new Point((int)(right-m.Width+s),(int)Math.Round(Y)),o=Point.Empty;Size z=m.Size;IntPtr c=CreateCompatibleDC(IntPtr.Zero),b=m.GetHbitmap(Color.FromArgb(0)),was=SelectObject(c,b);try{int f=0x01000000|((int)(Math.Max(0,Math.Min(1,Op))*255)<<16);UpdateLayeredWindow(Handle,IntPtr.Zero,ref p,ref z,c,ref o,0,ref f,2);}finally{SelectObject(c,was);DeleteObject(b);DeleteDC(c);}}
public void Up(){if(!Visible)Show();SetWindowPos(Handle,new IntPtr(-1),0,0,0,0,0x53);}
protected override void OnMouseMove(MouseEventArgs e){Over=true;bool h=X.Contains(e.Location);Cursor=Body.Contains(e.Location)?Cursors.Hand:Cursors.Default;if(h!=Hot){Hot=h;DmBell.Draw(this);}}
protected override void OnMouseLeave(EventArgs e){Over=false;if(Hot){Hot=false;DmBell.Draw(this);}}
protected override void OnMouseUp(MouseEventArgs e){if(Out||e.Button!=MouseButtons.Left&&e.Button!=MouseButtons.Middle||!Body.Contains(e.Location))return;DmBell.Click(this,e.Button==MouseButtons.Middle||X.Contains(e.Location));}
protected override void Dispose(bool d){if(A!=null)A.Dispose();if(B!=null)B.Dispose();A=B=null;base.Dispose(d);}
}
public static class DmBell{
[StructLayout(LayoutKind.Sequential)] struct RC{public int l,t,r,b;}
[DllImport(~user32.dll~)] static extern bool GetWindowRect(IntPtr h,out RC r);
[DllImport(~dwmapi.dll~)] static extern int DwmGetWindowAttribute(IntPtr h,int a,out int v,int n);
delegate void Ev(IntPtr h,uint e,IntPtr w,int o,int c,uint t,uint m);
[DllImport(~user32.dll~)] static extern IntPtr SetWinEventHook(uint a,uint b,IntPtr m,Ev f,uint p,uint t,uint g);
[DllImport(~user32.dll~)] static extern bool UnhookWinEvent(IntPtr h);
[DllImport(~user32.dll~,CharSet=CharSet.Unicode)] static extern IntPtr FindWindowExW(IntPtr p,IntPtr a,string c,string n);
[DllImport(~user32.dll~)] static extern bool IsWindow(IntPtr h);
[DllImport(~user32.dll~)] static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
[DllImport(~user32.dll~)] static extern int GetWindowLongW(IntPtr h,int i);
[DllImport(~user32.dll~)] static extern int SetWindowLongW(IntPtr h,int i,int v);
[DllImport(~user32.dll~)] static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);
public static string Pre=~~;static readonly object gate=new object();static TaskCompletionSource<bool> bell=new TaskCompletionSource<bool>();
static Form root;static ManualResetEvent ready=new ManualResetEvent(false);static List<DmCard> L=new List<DmCard>();static System.Windows.Forms.Timer t,s;static Stopwatch w=Stopwatch.StartNew();
static IntPtr hook,wnd,all;static uint pid;static Ev keepAlive,any;static volatile bool hide;static bool exit;static long rang;
static void Tell(string x){Console.Out.WriteLine(Pre+x);Console.Out.Flush();}
public static Task Next(){lock(gate)return bell.Task;}
static void Ring(){TaskCompletionSource<bool> b;lock(gate){b=bell;bell=new TaskCompletionSource<bool>();}b.TrySetResult(true);}
public static void Start(){if(root!=null)return;ready.Reset();Thread h=new Thread(Loop);h.SetApartmentState(ApartmentState.STA);h.IsBackground=true;h.Start();ready.WaitOne(8000);}
static void Loop(){try{if(!exit){exit=true;AppDomain.CurrentDomain.ProcessExit+=delegate{hide=false;Veil(false);};}Form f=new Form();IntPtr h=f.Handle;t=new System.Windows.Forms.Timer();t.Interval=15;t.Tick+=delegate{Step();};s=new System.Windows.Forms.Timer();s.Interval=2000;s.Tick+=delegate{Scan();};root=f;Scan();s.Start();ready.Set();Application.Run();}catch(Exception){}finally{hide=false;Veil(false);if(hook!=IntPtr.Zero)UnhookWinEvent(hook);if(all!=IntPtr.Zero)UnhookWinEvent(all);all=hook=wnd=IntPtr.Zero;pid=0;foreach(DmCard c in L)c.Dispose();L.Clear();root=null;ready.Set();}}
static void Do(MethodInvoker f){Form r=root;if(r!=null)try{r.BeginInvoke(f);}catch(Exception){}}
public static void Stop(){Do(delegate{Application.ExitThread();});for(int i=0;i<40&&root!=null;i++)Thread.Sleep(25);}
public static void Hide(bool x){if(hide==x)return;hide=x;Do(delegate{Veil(hide);});}
public static bool Shown(){int c;RC r;IntPtr h=wnd;return h!=IntPtr.Zero&&DwmGetWindowAttribute(h,14,out c,4)==0&&c==0&&GetWindowRect(h,out r)&&r.b>r.t;}
static void Veil(bool x){IntPtr h=wnd;if(h==IntPtr.Zero||!IsWindow(h))return;int q=GetWindowLongW(h,-20);if(x){if((q&0x80020)!=0x80020){SetWindowLongW(h,-20,q|0x80020);SetLayeredWindowAttributes(h,0,0,2);}}else if((q&0x80000)!=0){SetLayeredWindowAttributes(h,0,255,2);SetWindowLongW(h,-20,q&-524321);}}
static void Scan(){if(wnd!=IntPtr.Zero&&IsWindow(wnd)){Veil(hide);return;}wnd=IntPtr.Zero;foreach(string n in new string[]{~\u00DAj \u00E9rtes\u00EDt\u00E9s~,~New notification~}){wnd=FindWindowExW(IntPtr.Zero,IntPtr.Zero,~Windows.UI.Core.CoreWindow~,n);if(wnd!=IntPtr.Zero)break;}if(wnd==IntPtr.Zero){if(all==IntPtr.Zero){if(any==null)any=delegate(IntPtr q,uint e,IntPtr x,int o,int c,uint a,uint b){if(o==0&&wnd==IntPtr.Zero){Scan();if(wnd!=IntPtr.Zero)Ring();}};all=SetWinEventHook(0x8018,0x8018,IntPtr.Zero,any,0,0,0);}return;}if(all!=IntPtr.Zero){UnhookWinEvent(all);all=IntPtr.Zero;}
if(!hide)Veil(false);else{SetLayeredWindowAttributes(wnd,0,0,2);Veil(true);}
uint p;GetWindowThreadProcessId(wnd,out p);if(p==pid&&hook!=IntPtr.Zero)return;if(hook!=IntPtr.Zero)UnhookWinEvent(hook);pid=p;if(keepAlive==null)keepAlive=Seen;hook=SetWinEventHook(0x800B,0x8018,IntPtr.Zero,keepAlive,p,0,0);}
static void Seen(IntPtr h,uint e,IntPtr x,int o,int c,uint a,uint b){if(x!=wnd||o!=0||e!=0x800B&&e!=0x8018)return;try{if(hide)Veil(true);bool n=e==0x8018;if(n||w.ElapsedMilliseconds-rang>250){rang=w.ElapsedMilliseconds;Ring();}if(n)foreach(DmCard d in L)d.Up();}catch(Exception){}}
static Bitmap Pic(string q,float k){using(MemoryStream m=new MemoryStream(Convert.FromBase64String(q)))using(Image i=Image.FromStream(m)){Bitmap b=new Bitmap((int)Math.Round(i.Width*k),(int)Math.Round(i.Height*k),PixelFormat.Format32bppPArgb);using(Graphics g=Graphics.FromImage(b)){g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.PixelOffsetMode=PixelOffsetMode.HighQuality;g.DrawImage(i,new Rectangle(0,0,b.Width,b.Height));}return b;}}
static Rectangle R(string[] a,int i,float k){return new Rectangle((int)(int.Parse(a[i])*k),(int)(int.Parse(a[i+1])*k),(int)(int.Parse(a[i+2])*k),(int)(int.Parse(a[i+3])*k));}
public static void Put(string[] a){Do(delegate{try{float k=(float)Screen.PrimaryScreen.Bounds.Width/int.Parse(a[3]);if(Math.Abs(k-1)<0.01f)k=1;DmCard c=new DmCard();c.Id=a[2];c.Time=long.Parse(a[4]);c.Body=R(a,5,k);c.X=R(a,9,k);c.A=Pic(a[13],k);c.B=Pic(a[14],k);DmCard o=L.Find(delegate(DmCard x){return x.Id==c.Id&&!x.Out;});if(o!=null)Gone(o);L.Add(c);int n=0;for(int i=L.Count-1;i>=0;i--)if(!L[i].Out&&++n>4)Gone(L[i]);Place();c.Y=c.From=c.To;Draw(c);c.Up();Draw(c);t.Interval=15;t.Start();}catch(Exception e){Tell(~E~+e.Message.Replace((char)10,(char)32));}});}
public static void Drop(string id){Do(delegate{foreach(DmCard c in L.ToArray())if(id==~*~||c.Id==id)Gone(c);});}
static int Right(){return Screen.PrimaryScreen.WorkingArea.Right;}
static void Place(){int y=Screen.PrimaryScreen.WorkingArea.Bottom;for(int i=L.Count-1;i>=0;i--){DmCard c=L[i];if(c.Out)continue;Rectangle r=c.Body;y-=r.Height+(int)(r.X*0.6f);float g=y-r.Y;if(g!=c.To){c.From=c.Y;c.To=g;c.T0=w.ElapsedMilliseconds;}}}
public static void Draw(DmCard c){try{if(c.A!=null)c.Send(Right());}catch(Exception){}}
static void Gone(DmCard c){if(c.Out)return;c.Out=true;Place();t.Interval=15;t.Start();}
public static void Click(DmCard c,bool x){Tell((x?~X~:~C~)+c.Id);Gone(c);}
static long was;static void Step(){long n=w.ElapsedMilliseconds,d=Math.Min(100,n-was);was=n;bool over=false,busy=false;foreach(DmCard c in L)if(c.Over&&!c.Out)over=true;
foreach(DmCard c in L.ToArray()){float op=c.Op,y=c.Y;c.Op=c.Out?Math.Max(0,c.Op-d/180f):Math.Min(1,c.Op+d/200f);float q=Math.Min(1,(n-c.T0)/260f),z=1-q;c.Y=c.From+(c.To-c.From)*(1-z*z*z);if(c.Out&&c.Op<=0){L.Remove(c);c.Hide();c.Dispose();continue;}if(!over&&!c.Out){c.Time-=d;if(c.Time<=0)Gone(c);}if(op!=c.Op||y!=c.Y){busy=true;Draw(c);}}
if(L.Count==0)t.Stop();else t.Interval=busy?15:60;}
}`;
 const NOTE=String.raw`Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition ('${CS}' -replace '~',[string][char]34);
Add-Type -AssemblyName System.Runtime.WindowsRuntime;if($dmn){[DmBell]::Pre=[string]$dmn+$u}else{[DmBell]::Pre=''};
$null=[Windows.UI.Notifications.Management.UserNotificationListener,Windows.UI.Notifications.Management,ContentType=WindowsRuntime];
$null=[Windows.UI.Notifications.UserNotification,Windows.UI.Notifications,ContentType=WindowsRuntime];$null=[Windows.UI.Notifications.KnownNotificationBindings,Windows.UI.Notifications,ContentType=WindowsRuntime];
$at=@([System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -match '^IAsyncOperation.1$'})[0];
function Wait1($o,$t){$k=$at.MakeGenericMethod($t).Invoke($null,@($o));if(-not $k.Wait(8000)){throw 'slow'};$k.Result};
$ls=[Windows.UI.Notifications.Management.UserNotificationListener]::Current;$lt=[Collections.Generic.IReadOnlyList[Windows.UI.Notifications.UserNotification]];
if([string](Wait1 ($ls.RequestAccessAsync()) ([Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus])) -ne 'Allowed'){throw 'noaccess'};
function One($x){([string]$x -replace '[\x00-\x09\x0b-\x1f]',' ') -replace '\n',' '};$seen=New-Object Collections.Generic.HashSet[uint32];$first=$true;$bad=0;$on=$true;
function Look{$new=0;foreach($q in @(Wait1 ($ls.GetNotificationsAsync([Windows.UI.Notifications.NotificationKinds]::Toast)) $lt)){if($null -eq $q -or -not $seen.Add($q.Id) -or $script:first){continue};$new++;$n='';$i='';$x=@();
try{$n=One $q.AppInfo.DisplayInfo.DisplayName;$i=One $q.AppInfo.AppUserModelId}catch{};try{$x=@($q.Notification.Visual.GetBinding([Windows.UI.Notifications.KnownNotificationBindings]::ToastGeneric).GetTextElements()|ForEach-Object{One $_.Text})}catch{};
Say ('N'+((@([string]$q.Id,$i,$n,[string]$q.CreationTime.ToUnixTimeMilliseconds())+$x) -join $u))};$script:first=$false;$script:bad=0;return $new};
function Run($a){switch($a[1]){'hide'{$script:on=$a[2] -eq '1';[DmBell]::Hide($script:on);return ''}'put'{[DmBell]::Put([string[]]$a);return ''}'drop'{[DmBell]::Drop($a[2]);return ''}'rm'{foreach($i in $a[2..($a.Count-1)]){try{$ls.RemoveNotification([uint32]$i)}catch{}};return ''}default{throw 'unknown'}}};
try{[void](Look);[DmBell]::Start();Say 'READY';$r=Feed;$t=$r.ReadLineAsync();$soon=0;
while($true){$b=[DmBell]::Next();$i=[Threading.Tasks.Task]::WaitAny([Threading.Tasks.Task[]]@($t,$b),$(if($soon){250}elseif([DmBell]::Shown()){600}else{4000}));
if($i -eq 0){$l=$t.Result;if($null -eq $l){break};$t=$r.ReadLineAsync();$a=@($l.Split([char]31));try{$o=Run $a;Say ('R'+$a[0]+$u+'1'+$u+$o)}catch{Say ('R'+$a[0]+$u+'0'+$u+(Why $_))};continue};
if($i -eq 1){$soon=6}elseif($soon){$soon--};try{if(Look){$soon=0};if($on){[DmBell]::Hide($true)}}catch{$bad++;if($bad -gt 3){[DmBell]::Hide($false)};if($bad -gt 20){throw}}}}finally{[DmBell]::Stop()}`;
 const KEY='dm-bell',MAX=50,OWN='hu.desktopmanager.app',W=380,PAD=26,SHOW=7000;
 let l=[];const reread=()=>{const o=parse(get(KEY));l=Array.isArray(o)?o.filter(x=>x&&typeof x.id=='string'&&typeof x.n=='string'&&typeof x.a=='string'&&Date.now()-x.at<6048e5).slice(0,MAX):[]};reread();
 let p=null,sent='',busy=false,next=0,fails=0,why='';const keep_=()=>{l.length=Math.min(l.length,MAX);put(KEY,JSON.stringify(l))},redo=()=>calm(()=>{drawBar();drawCenter()});
 const want=()=>!SCR&&WinApp.on&&WinApp.perm=='granted'&&S.ntOn&&S.ntwin,on=()=>!!p?.on&&sent=='1';
 async function sync(){if(!want()){if(p&&!busy){p.stop();p=null;sent='';why=''}return}if(busy||on()||Date.now()<next)return;busy=true;
  try{p||=Psh(NOTE,{share:true,line,gone(){sent=''}});await p.ask('hide',[1],25000);sent='1';fails=0;why=''}catch(e){sent='';why=/noaccess/.test(e.message)?'noaccess':'err';p?.stop();next=Date.now()+Math.min(6e5,15e3*2**fails++)}busy=false}
 function line(x){const c=x[0],r=x.slice(1);
  if(c=='N'){const[wid,a,n,at,...tx]=r.split('\x1f');if(a==OWN)return;const s=tx.map(v=>v.trim()).filter(Boolean);add({wid,a,n:n.slice(0,80)||'Windows',t:(s.shift()||t('New notification')).slice(0,200),x:s.join(' ').slice(0,500),at:+at||Date.now()})}
  else if(c=='C'){if(r.startsWith('own'))return Running.home();const n=l.find(n=>n.id==r);if(n)open(n)}}
 function add(o){const n={id:'b'+uid(),read:false,...o};l.unshift(n);keep_();redo();pop(n)}
 /* ---- the card ---- */
 const cx=document.createElement('canvas').getContext('2d');
 /* the letters are drawn line by line, so the lines are made here */
 function lines(s,font,w,max){cx.font=font;const o=[];let a='';for(let q of s.split(/\s+/)){while(cx.measureText(q).width>w){let i=q.length;while(i>1&&cx.measureText((a?a+' ':'')+q.slice(0,i)).width>w)i--;if(i<2&&a){o.push(a);a='';continue}o.push((a?a+' ':'')+q.slice(0,i));a='';q=q.slice(i)}const b=a?a+' '+q:q;if(cx.measureText(b).width>w){o.push(a);a=q}else a=b}if(a)o.push(a);
  if(o.length>max){o.length=max;let e=o[max-1];while(e&&cx.measureText(e+'…').width>w)e=e.slice(0,-1);o[max-1]=e.trimEnd()+'…'}return o}
 const known_=n=>S.apps.find(a=>fold(a.n)==fold(n.n)),face=n=>orb(known_(n)?.i||(n.own?'bell':guess(n.n,'app')),'',n.own?'':n.n,n.own?null:'');
 function card(n){const e=document.createElement('div'),f=getComputedStyle(document.body).fontFamily,k=S.size>3?S.size/16:S.size||1,w=W-136;e.className='toast wnt';e.style.width=W+'px';
  const L=(s,c,wt,z,m)=>lines(s,`${wt} ${z*k}px ${f}`,w,m).map(x=>`<span class="${c}">${esc(x)}</span>`).join('');
  e.innerHTML=`${face(n)}<div class="grow"><span class="wna mute">${esc(n.n)}</span>${L(n.t,'wnh',650,14.5,n.x?1:2)}${n.x?L(n.x,'wnx',400,14,3):''}</div><button class="ic x" aria-label="${esc(t('Close'))}">${ic('x')}</button>`;e.style.setProperty('--wk',k);return e}
 function pop(n,ms=SHOW){if(S.locked||S.dnd||Game.hold())return;if(document.hasFocus()&&!document.hidden||!WinApp.on)return here(n,ms);far(n,ms).catch(()=>{})}
 function here(n,ms){const e=card(n);let tm;const off=()=>{clearTimeout(tm);e.remove()},go=()=>tm=setTimeout(off,ms);e.querySelector('.x').onclick=v=>{v.stopPropagation();off()};e.onclick=()=>{off();open(n)};e.onpointerenter=()=>clearTimeout(tm);e.onpointerleave=go;
  $('toasts').append(e);Glass.soon();while($('toasts').children.length>5)$('toasts').firstChild.remove();go()}
 /* over other programs: the same card as a picture, and once more with the X lit up */
 async function far(n,ms){if(!on())return;const k=Skin.k,wall=await Skin.behind(screen.width,screen.height),[p1,p2]=[false,true].map(hot=>{const e=card(n);e.style.cssText+=';position:absolute;right:14px;bottom:14px;animation:none';if(hot)e.classList.add('hot');
   return Skin.stage(e,()=>{const r=e.getBoundingClientRect(),need=Glass.need('card',e,r);if(need)e.style.setProperty('--need',need);e.style.transition='none';const x=e.querySelector('.x').getBoundingClientRect();return{s:Skin.read(e),r,turn:parseFloat(getComputedStyle(e).borderTopLeftRadius)||20,x:[x.left-r.left,x.top-r.top,x.width,x.height]}})});
  const under=g=>{const{r,turn}=p1;g.save();g.beginPath();g.roundRect(.5,.5,r.width-1,r.height-1,turn);g.clip();g.drawImage(wall.c,r.left*wall.k,r.top*wall.k,r.width*wall.k,r.height*wall.k,0,0,r.width,r.height);g.restore()};
  const[a,b]=await Promise.all([p1,p2].map(q=>Skin.draw(q.s,k,PAD,under,'bell'+n.id+(q==p2)))),q=v=>Math.round(v*k),z=p1;
  await p.ask('put',[n.id,q(screen.width),ms,q(PAD),q(PAD),q(z.r.width),q(z.r.height),q(PAD+z.x[0]),q(PAD+z.x[1]),q(z.x[2]),q(z.x[3]),a.d,b.d],10000)}
 /* ---- a click: the program that sent it ---- */
 function drop(n){l=l.filter(x=>x!=n);keep_();redo();if(on()){p.ask('drop',[n.id]).catch(()=>{});if(n.wid)p.ask('rm',[n.wid]).catch(()=>{})}}
 async function open(n){lastUse=Date.now();closePanels();if(n.own||n.demo){drop(n);return}drop(n);if(!WinApp.on)return say(t('In the Windows app this opens {n}.',{n:n.n}));
  const q=fold(n.n),id=n.a.toLowerCase(),g=Running.groups().find(g=>fold(g.n)==q||g.w.some(w=>fold(w.desc)==q||w.exe.length>3&&(q.replace(/ /g,'')==w.exe.toLowerCase()||id.split(/[.!_]/).includes(w.exe.toLowerCase()))));
  if(g)return Running.front(g.w[0].id);
  const a=known_(n);if(a)return run(a);const x='shell:AppsFolder\\'+n.a,m=(await WinApp.installed().catch(()=>[])).find(i=>i.x.toLowerCase()==x.toLowerCase()||fold(i.n)==q);
  if(m)return run({id:'bell',n:m.n,x:m.x,l:m.l||''});await Running.home();say(t('{n} has no window that could be opened.',{n:n.n}))}
 const find_=id=>l.find(n=>n.id==id);
 /* for reminders and alarms of this app while another program is in front */
 if(!SCR)Screens.hear('bell',({k,v})=>k=='clear'?api.clear():k=='read'?api.read():api[k](v));const far_=(k,v)=>{const o=!v||!!find_(v);if(o)Screens.send(0,'bell',{k,v});return o};
 async function own(body){if(!on()||S.locked&&!body)return false;try{await far({id:'own'+uid(),own:true,n:t('Desktop manager'),t:String(body).slice(0,200),x:''},12000);return true}catch(e){return false}}
 function trial(){const s=S.lang=='hu'?['Discord','Bence','Szia! Jössz ma este játszani? Nyolckor kezdünk, és még egy hely van a csapatban.']:['Discord','Ben','Hi! Are you coming to play tonight? We start at eight and one place is left in the team.'];pop({id:'try'+uid(),demo:true,a:'',n:s[0],t:s[1],x:s[2],at:Date.now()})}
 setInterval(sync,1000);
 const api={sync,own,trial,reread,get on(){return on()},get list(){return l},get why(){return want()?why:''},read(){l.forEach(n=>n.read=true);keep_()},clear(){const w=l.map(n=>n.wid).filter(Boolean);l=[];keep_();if(on()){p.ask('drop',['*']).catch(()=>{});if(w.length)p.ask('rm',w).catch(()=>{})}},del(id){const n=find_(id);if(n)drop(n);return!!n},open(id){const n=find_(id);if(n)open(n);return!!n},script:()=>PSH_BASE+NOTE,add,
  row:n=>`<div class="note wnl"><button data-act="logopen" data-v="${n.id}" class="grow">${face(n)}<span class="grow"><span class="mute small">${esc(n.n)}</span><b class="cut">${esc(n.t)}</b>${n.x?`<span class="wnt3">${esc(n.x)}</span>`:''}<span class="mute small">${new Date(n.at).toLocaleDateString(locale(),{month:'short',day:'numeric'})}, ${clock(new Date(n.at))}</span></span></button>${btn('logdel','x',t('Delete'),`data-v="${n.id}"`)}</div>`};
 /* the list belongs to the main window */
 if(SCR)Object.assign(api,{read:()=>far_('read'),clear:()=>far_('clear'),del:id=>far_('del',id),open:id=>{const o=far_('open',id);if(o)closePanels();return o}});return api
})();
