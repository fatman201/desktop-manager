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
   ===================================================================== */
const PSH_BASE=String.raw`$ErrorActionPreference='Stop';try{[Console]::OutputEncoding=New-Object Text.UTF8Encoding $false}catch{};
$u=[string][char]31;$v=[string][char]30;
function Say($s){[Console]::Out.WriteLine($s);[Console]::Out.Flush()};
function Why($e){$x=$e.Exception;while($x.InnerException){$x=$x.InnerException};$n=$x.GetType().Name;if($n -match 'Unauthorized|Security'){'denied'}elseif($n -match 'NotFound|DriveNot'){'missing'}elseif($x -is [IO.IOException] -and ($x.HResult -band 65535) -in 32,33){'inuse'}else{($x.Message -replace '[\x00-\x1f]',' ')}};`;
function Psh(script,{idle=0,line,gone}={}){
 let proc=null,n=0,ready=null,timer=0;const wait=new Map();
 const stop=why=>{const p=proc;proc=null;ready=null;clearTimeout(timer);for(const f of wait.values())f.no(Object.assign(new Error(why||'ended'),{code:'ended'}));wait.clear();if(p){p.stdin?.end?.()?.catch?.(()=>{});p.kill?.()?.catch?.(()=>{})}};
 function start(){return ready||=new Promise((ok,no)=>{let buf='',err='',p;const fail=m=>{no(Object.assign(new Error(m),{code:/EPERM/.test(m)?'perm':'ended'}));if(proc==p||!proc){stop(m);gone?.(m)}};
  try{p=WinApp.desk.childProcess.spawn('powershell.exe',['-NoProfile','-NonInteractive','-InputFormat','None','-Command',(PSH_BASE+script).replace(/\s*\n\s*/g,' ')])}catch(e){proc=null;return fail(String(e.message||e))}
  proc=p;const guard=setTimeout(()=>fail('PowerShell gave no answer'),25000);
  p.stdout.on('data',s=>{if(proc!=p)return;buf+=s;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).replace(/^\uFEFF|\r$/g,'');buf=buf.slice(i+1);
   if(l=='READY'){clearTimeout(guard);ok()}
   else if(l[0]=='R'){const[id,good,...r]=l.slice(1).split('\x1f'),f=wait.get(+id),x=r.join('\x1f');if(f){wait.delete(+id);good=='1'?f.ok(x):f.no(Object.assign(new Error(x),{code:x}))}}
   else line?.(l)}});
  p.stderr?.on('data',s=>{if(err.length<2000)err+=s});
  const end=m=>{clearTimeout(guard);if(proc==p)fail((err.trim()||m).replace(/\s+/g,' ').slice(0,300))};
  p.on('exit',c=>setTimeout(()=>end('PowerShell, '+c),50));p.on('error',e=>end(String(e?.message||e)))})}
 /* idle: a process that is needed only now and then ends after this long */
 const rest=()=>{clearTimeout(timer);if(idle)timer=setTimeout(()=>wait.size?rest():stop(),idle)};
 return{start,stop,get on(){return!!proc},raw(l){proc?.stdin.write(l.replace(/[\r\n]/g,'')+'\n')?.catch?.(()=>{})},
  async ask(op,args=[],ms=30000){await start();rest();const id=++n;return new Promise((ok,no)=>{const tm=ms&&setTimeout(()=>{if(wait.delete(id))no(Object.assign(new Error('slow'),{code:'slow'}))},ms),end=f=>x=>{clearTimeout(tm);f(x)};wait.set(id,{ok:end(ok),no:end(no)});
   const l=[id,op,...args].map(a=>String(a).replace(/[\x00-\x1f]/g,'')).join('\x1f')+'\n',r=proc.stdin.write(l);r?.catch?.(e=>{if(wait.delete(id)){clearTimeout(tm);no(e)}})})}}}
/* reads a line at a time and answers it with the function Run */
const PSH_LOOP=String.raw`Say 'READY';$r=New-Object IO.StreamReader([Console]::OpenStandardInput());
while($true){$l=$r.ReadLine();if($null -eq $l){break};$a=@($l.Split([char]31));try{$o=Run $a;Say ('R'+$a[0]+$u+'1'+$u+$o)}catch{Say ('R'+$a[0]+$u+'0'+$u+(Why $_))}}`;
