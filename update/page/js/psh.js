'use strict';
/* =====================================================================
   PSH: a small PowerShell process that answers questions of this page.

   Works only in the Windows app, after starting programs was allowed.
   js/pc.js uses it for the files of the computer, js/spotify.js for the
   music that Spotify plays. It ends when this app closes.

   One line in:  number, command, values          (kept apart by \x1f)
   One line out: R, number, 1 or 0, answer        (rows kept apart by \x1e)
   Values go in through this line and never into a command, so a file name
   can't be run as code. The script may hold no double quotes.

   share:true  the script gets a thread of its own inside one process that
   all such scripts use together (HOST). Each PowerShell takes about 80 MB,
   a thread only a few. If the shared process fails, or a script does not
   start in it, the script gets a process of its own as before.
   The threads are MTA: an STA one never ended, and the whole process hung.
   What needs STA (the clipboard, js/watch.js) starts a short thread itself.
   ===================================================================== */
const PSH_KIT=String.raw`$ErrorActionPreference='Stop';$u=[string][char]31;$v=[string][char]30;
function Why($e){$x=$e.Exception;while($x.InnerException){$x=$x.InnerException};$n=$x.GetType().Name;if($n -match 'Unauthorized|Security'){'denied'}elseif($n -match 'NotFound|DriveNot'){'missing'}elseif($x -is [IO.IOException] -and ($x.HResult -band 65535) -in 32,33){'inuse'}else{($x.Message -replace '[\x00-\x1f]',' ')}};`,
 PSH_BASE=PSH_KIT+String.raw`try{[Console]::OutputEncoding=New-Object Text.UTF8Encoding $false}catch{};
function Say($s){[Console]::Out.WriteLine($s);[Console]::Out.Flush()};
function Feed{New-Object IO.StreamReader([Console]::OpenStandardInput())};`,
 /* the same three helpers for a script inside the shared process: $dmn is its number, $dmr its own line of questions */
 PSH_SHARE=PSH_KIT+String.raw`function Say($s){[Console]::Out.WriteLine($dmn+$u+$s);[Console]::Out.Flush()};function Feed{$dmr};`,
 /* in:  N number, script   I number, line   X number (stop)   T (give memory back)
    out: number, line       E number, why it ended       T memory given back */
 PSH_HOST=PSH_BASE+String.raw`$all=@{};$old=New-Object Collections.ArrayList;
function Sweep{foreach($c in @($old)){if($c.p.InvocationStateInfo.State -notin 'Running','Stopping'){$old.Remove($c);try{$c.p.Dispose();$c.s.Dispose();$c.r.Dispose()}catch{}}}};
function Trim{if(-not ('DmHost' -as [type])){Add-Type -TypeDefinition ('using System;using System.Runtime.InteropServices;public static class DmHost{[DllImport(~kernel32.dll~)] static extern IntPtr GetCurrentProcess();[DllImport(~kernel32.dll~)] static extern bool SetProcessWorkingSetSize(IntPtr p,IntPtr a,IntPtr b);public static void Slim(){GC.Collect();SetProcessWorkingSetSize(GetCurrentProcess(),new IntPtr(-1),new IntPtr(-1));}}' -replace '~',[string][char]34)};[DmHost]::Slim()};
function New1($n,$t){$c=@{};$q=New-Object IO.Pipes.AnonymousPipeServerStream ([IO.Pipes.PipeDirection]::Out),([IO.HandleInheritability]::None),1048576;
$c.r=New-Object IO.StreamReader(New-Object IO.Pipes.AnonymousPipeClientStream ([IO.Pipes.PipeDirection]::In),$q.ClientSafePipeHandle);$c.w=New-Object IO.StreamWriter $q,(New-Object Text.UTF8Encoding $false);$c.w.AutoFlush=$true;
$c.s=[Management.Automation.Runspaces.RunspaceFactory]::CreateRunspace([Management.Automation.Runspaces.InitialSessionState]::CreateDefault2());$c.s.ApartmentState='MTA';$c.s.ThreadOptions='ReuseThread';$c.s.Open();$c.s.SessionStateProxy.SetVariable('dmn',$n);$c.s.SessionStateProxy.SetVariable('dmr',$c.r);
$c.p=[Management.Automation.PowerShell]::Create();$c.p.Runspace=$c.s;[void]$c.p.AddScript('try{'+$t+'}catch{$dme=$_}finally{[Console]::Out.WriteLine(''E''+$dmn+[char]31+$(if($dme){[string]$dme -replace ''[\x00-\x1f]'','' ''}));[Console]::Out.Flush()}').AddCommand('Out-Null');[void]$c.p.BeginInvoke();$all[$n]=$c};
$r=Feed;Say 'HOST';
while($true){$l=$r.ReadLine();if($null -eq $l){break};if(-not $l){continue};$k=$l[0];$n,$t=$l.Substring(1).Split([char[]]@([char]31),2);
try{if($k -ceq 'N'){Sweep;New1 $n $t}elseif($k -ceq 'I'){$c=$all[$n];if($c){$c.w.WriteLine($t)}}elseif($k -ceq 'X'){$c=$all[$n];if($c){$all.Remove($n);[void]$old.Add($c);try{$c.w.Dispose()}catch{};[void]$c.p.BeginStop($null,$null)}}elseif($k -ceq 'T'){Sweep;Trim;Say 'T'}}catch{if($k -ceq 'N'){Say ('E'+$n+$u+(Why $_))}}};
[Environment]::Exit(0)`;
const PshHost=(()=>{
 let proc=null,ready=null,n=0,bad=0,slim=0,rest=0,hung=0;const all=new Map(),idle=new Map(),one=s=>s.replace(/\s*\n\s*/g,' ');
 const put=l=>proc?.stdin.write(l+'\n')?.catch?.(()=>{});
 function lost(p,m){if(proc!=p)return;proc=null;ready=null;clearTimeout(slim);clearTimeout(rest);clearTimeout(hung);idle.clear();p?.stdin?.end?.()?.catch?.(()=>{});p?.kill?.()?.catch?.(()=>{});const l=[...all.values()];all.clear();if(m&&!/EPERM/.test(m))bad++;for(const c of l)c.end(m||'ended')}
 function start(){return ready||=new Promise((ok,no)=>{let buf='',err='',p;
  try{p=WinApp.desk.childProcess.spawn('powershell.exe',['-NoProfile','-NonInteractive','-InputFormat','None','-Command',one(PSH_HOST)])}catch(e){ready=null;return no(e)}
  proc=p;const fail=m=>{clearTimeout(guard);no(new Error(m));lost(p,m)},guard=setTimeout(()=>fail('PowerShell gave no answer'),25000),end=m=>fail((err.trim()||m).replace(/\s+/g,' ').slice(0,300));
  p.stdout.on('data',s=>{if(proc!=p)return;buf+=s;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).replace(/^\uFEFF|\r$/g,'');buf=buf.slice(i+1);if(l=='HOST'){clearTimeout(guard);ok();continue}if(l=='T'){clearTimeout(hung);continue}
   const e=l[0]=='E',k=l.indexOf('\x1f'),c=k>0&&all.get(+l.slice(e?1:0,k)),x=l.slice(k+1);if(!c){if(e)for(const[s,i]of idle)if(i==+l.slice(1,k)){idle.delete(s);put('X'+i)}continue}if(e){all.delete(c.n);put('X'+c.n);c.end(x||'ended')}else c.line(x)}});
  p.stderr?.on('data',s=>{if(err.length<2000)err+=s});p.on('exit',c=>setTimeout(()=>end('PowerShell, '+c),50));p.on('error',e=>end(String(e?.message||e)))})}
 /* the start leaves a lot behind: it is given back once things are quiet. With no script at work the process ends.
    No answer to T: the process hangs, a new one is needed */
 const later=()=>{clearTimeout(slim);clearTimeout(rest);if(all.size)slim=setTimeout(()=>{const p=proc;put('T');clearTimeout(hung);hung=setTimeout(()=>lost(p,'PowerShell hung'),30000)},25000);else rest=setTimeout(()=>{if(!all.size&&proc)lost(proc)},30000)};
 return{get ok(){return bad<2},get size(){return all.size},script:()=>one(PSH_HOST),
  /* gives {write, end}; line and end are called for what comes back. A script that only waits for questions is kept when it ends quietly:
     starting it again would cost memory each time */
  async open(script,line,end){await start();const old=idle.get(script),c={n:old||++n,line,end};all.set(c.n,c);if(old){idle.delete(script);setTimeout(()=>all.get(c.n)==c&&line('READY'))}else put('N'+c.n+'\x1f'+one(PSH_SHARE+script));later();
   return{write:l=>proc?.stdin.write('I'+c.n+'\x1f'+l+'\n'),end(quiet){if(all.get(c.n)!=c)return;all.delete(c.n);if(quiet&&script.endsWith(PSH_LOOP)&&!idle.has(script))idle.set(script,c.n);else put('X'+c.n);later()}}}}
})();
function Psh(script,{idle=0,line,gone,share}={}){
 /* a window on another screen asks the main one: one helper is enough for all */
 if(SCR&&share)return{start:async()=>{},stop(){},get on(){return true},raw(){},ask:(op,args=[],ms=30000)=>Screens.ask(0,'psh',{script,op,args,ms,idle})};
 let alone=!share,up=false,sick=false,proc=null,n=0,ready=null,timer=0;const wait=new Map();
 const stop=why=>{const p=proc,quiet=up&&!sick&&!why&&!wait.size;up=sick=false;proc=null;ready=null;clearTimeout(timer);for(const f of wait.values())f.no(Object.assign(new Error(why||'ended'),{code:'ended'}));wait.clear();p?.end(quiet)};
 function start(){return ready||=new Promise((ok,no)=>{let p;const fail=m=>{clearTimeout(guard);no(Object.assign(new Error(m),{code:/EPERM/.test(m)?'perm':'ended'}));if(proc==p||!proc){stop(m);gone?.(m)}},end=m=>{if(proc==p)fail(m)},guard=setTimeout(()=>{if(mine)alone=true;fail('PowerShell gave no answer')},25000);
  const read=l=>{if(proc!=p)return;
   if(l=='READY'){clearTimeout(guard);up=true;ok()}
   else if(l[0]=='R'){const[id,good,...r]=l.slice(1).split('\x1f'),f=wait.get(+id),x=r.join('\x1f');if(f){wait.delete(+id);good=='1'?f.ok(x):f.no(Object.assign(new Error(x),{code:x}))}}
   else line?.(l)};
  const mine=!alone&&PshHost.ok;p=proc=mine?shared(read,m=>{if(proc==p&&!up)alone=true;end(m)}):own(read,end)})}
 /* both give {write, end} at once; what is written before the start is over waits */
 function shared(read,end){let l=null,off=false;const w=PshHost.open(script,read,end).then(x=>{l=x;if(off)x.end()},e=>{end(String(e?.message||e));throw e});w.catch(()=>{});return{write:x=>l?l.write(x):w.then(()=>l.write(x)),end(quiet){off=true;l?.end(quiet)}}}
 function own(read,end){let buf='',err='',p;try{p=WinApp.desk.childProcess.spawn('powershell.exe',['-NoProfile','-NonInteractive','-InputFormat','None','-Command',(PSH_BASE+script).replace(/\s*\n\s*/g,' ')])}catch(e){setTimeout(()=>end(String(e.message||e)));return{write(){},end(){}}}
  p.stdout.on('data',s=>{buf+=s;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).replace(/^\uFEFF|\r$/g,'');buf=buf.slice(i+1);read(l)}});
  p.stderr?.on('data',s=>{if(err.length<2000)err+=s});
  p.on('exit',c=>setTimeout(()=>end((err.trim()||'PowerShell, '+c).replace(/\s+/g,' ').slice(0,300)),50));p.on('error',e=>end(String(e?.message||e)));
  return{write:l=>p.stdin.write(l+'\n'),end(){p.stdin?.end?.()?.catch?.(()=>{});p.kill?.()?.catch?.(()=>{})}}}
 /* idle: a process that is needed only now and then ends after this long */
 const rest=()=>{clearTimeout(timer);if(idle)timer=setTimeout(()=>wait.size?rest():stop(),idle)};
 return{start,stop,get on(){return!!proc},raw(l){proc?.write(l.replace(/[\r\n]/g,''))?.catch?.(()=>{})},
  async ask(op,args=[],ms=30000){await start();rest();const id=++n;return new Promise((ok,no)=>{const tm=ms&&setTimeout(()=>{if(wait.delete(id)){sick=true;no(Object.assign(new Error('slow'),{code:'slow'}))}},ms),end=f=>x=>{clearTimeout(tm);f(x)};wait.set(id,{ok:end(ok),no:end(no)});
   const l=[id,op,...args].map(a=>String(a).replace(/[\x00-\x1f]/g,'')).join('\x1f'),r=proc.write(l);r?.catch?.(e=>{if(wait.delete(id)){clearTimeout(tm);no(e)}})})}}}
/* reads a line at a time and answers it with the function Run */
const PSH_LOOP=String.raw`Say 'READY';$r=Feed;
while($true){$l=$r.ReadLine();if($null -eq $l){break};$a=@($l.Split([char]31));try{$o=Run $a;Say ('R'+$a[0]+$u+'1'+$u+$o)}catch{Say ('R'+$a[0]+$u+'0'+$u+(Why $_))}}`;
{const for_=new Map();Screens.hear('psh',({script,op,args,ms,idle})=>{let p=for_.get(script);if(!p)for_.set(script,p=Psh(script,{idle:Math.max(2e4,idle||0),share:true}));return p.ask(op,args,ms)})}
