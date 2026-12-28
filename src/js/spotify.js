'use strict';
/* =====================================================================
   MUSIC: the Spotify panel at the side, laid out like the phone app.

   Two separate things in the Windows app:
   1. What plays now, and its buttons, come from the media controls of
      Windows. That needs no sign-in.
   2. Playlists, liked songs, search and starting a chosen song come from
      Spotify's Web API, after the person connected their account (SpApi).
      Spotify asks for Premium and an own Client ID for this.
   Songs sound from the Spotify program, which stays in the background.
   A browser shows made-up samples without sound.
   ===================================================================== */

/* ---- the account: sign-in and requests, sent by a small PowerShell process because the page itself may not reach other sites ---- */
const SpApi=(()=>{
 const NET=String.raw`Add-Type -AssemblyName System.Net.Http;[Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor 3072;
$c=New-Object Net.Http.HttpClient;$c.Timeout=[TimeSpan]::FromSeconds(20);
function Http($a){if($a[3] -notmatch '^https://(api|accounts)\.spotify\.com/'){throw 'host'};
$q=New-Object Net.Http.HttpRequestMessage ([Net.Http.HttpMethod]$a[2]),$a[3];if($a[4]){[void]$q.Headers.TryAddWithoutValidation('Authorization','Bearer '+$a[4])};
if($a[5]){$t=if($a[3] -match '^https://accounts'){'application/x-www-form-urlencoded'}else{'application/json'};$q.Content=New-Object Net.Http.StringContent $a[5],([Text.Encoding]::UTF8),$t}elseif($a[2] -ne 'GET'){$q.Content=New-Object Net.Http.StringContent ''};
$r=$c.SendAsync($q).GetAwaiter().GetResult();$b=$r.Content.ReadAsStringAsync().GetAwaiter().GetResult();$w='';if($r.Headers.RetryAfter -and $r.Headers.RetryAfter.Delta){$w=[int]$r.Headers.RetryAfter.Delta.TotalSeconds};$n=[int]$r.StatusCode;$r.Dispose();
(@([string]$n,[string]$w,($b -replace '[\x00-\x1f]',' ')) -join $u)};
function Login($a){$l=$null;foreach($p in @(8898,0)){try{$l=New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback),$p;$l.Start();break}catch{$l=$null}};if(-not $l){throw 'port'};
try{Say ('L'+$l.LocalEndpoint.Port);$w=[Diagnostics.Stopwatch]::StartNew();while($w.Elapsed.TotalSeconds -lt 300){if(-not $l.Pending()){Start-Sleep -Milliseconds 150;continue};$k=$l.AcceptTcpClient();try{$k.ReceiveTimeout=3000;$s=$k.GetStream();$g=(New-Object IO.StreamReader $s).ReadLine();
$ok=$g -match '^GET /callback\?(\S+) HTTP';$x=if($ok){$Matches[1]}else{''};$ok=$ok -and (('&'+$x+'&').Contains('&state='+$a[2]+'&'));$m=if($ok){$a[3]}else{'-'};
$h=[Text.Encoding]::UTF8.GetBytes('<!doctype html><meta charset=utf-8><title>Desktop Manager</title><body style=background:#10131f;color:#fff;font:24px/1.5&#32;system-ui;text-align:center;padding-top:20vh>'+$m);
$d=[Text.Encoding]::ASCII.GetBytes('HTTP/1.1 '+$(if($ok){'200 OK'}else{'404 Not Found'})+[char]13+[char]10+'Content-Type: text/html; charset=utf-8'+[char]13+[char]10+'Content-Length: '+$h.Length+[char]13+[char]10+'Connection: close'+[char]13+[char]10+[char]13+[char]10);$s.Write($d,0,$d.Length);$s.Write($h,0,$h.Length);$s.Flush();if($ok){return $x}}catch{}finally{$k.Close()}};throw 'slow'}finally{$l.Stop()}};
function Run($a){switch($a[1]){'http'{return (Http $a)}'login'{return (Login $a)}default{throw 'unknown'}}};`;
 const SCOPE='playlist-read-private playlist-read-collaborative user-library-read user-follow-read user-read-playback-state user-modify-playback-state user-read-recently-played';
 const REDIRECT='http://127.0.0.1:8898/callback',KEY='dm-sp';   /* not part of S, so it never gets into a backup */
 let acc=parse(get(KEY)),tok='',till=0,net=null,door=null,fresh=null,me='',hold=0;const err=(code,m)=>Object.assign(new Error(m||code),{code});
 if(!acc||!/^[0-9a-f]{32}$/i.test(acc.id)||typeof acc.r!='string')acc=null;
 const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),rnd=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
 const form=o=>Object.entries(o).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
 async function http(m,u,t='',b=''){net||=Psh(NET+PSH_LOOP,{idle:600000});const r=await net.ask('http',[m,u,t,b],30000),[st,w,...x]=r.split('\x1f');return{st:+st,wait:+w||0,j:parse(x.join('\x1f'))}}
 const forget=()=>{acc=null;tok='';me='';put(KEY,null)};
 async function token(o){const r=await http('POST','https://accounts.spotify.com/api/token','',form(o));if(r.st!=200||!r.j?.access_token){if(r.j?.error=='invalid_grant'){forget();throw err('again')}throw err(r.j?.error=='invalid_client'?'client':'login',r.j?.error_description||String(r.st))}
  tok=r.j.access_token;till=Date.now()+(r.j.expires_in-60)*1000;acc={id:o.client_id,r:r.j.refresh_token||acc?.r||''};put(KEY,JSON.stringify(acc))}
 /* only one renewal at a time: each one may replace the saved key */
 const renew=()=>fresh||=token({grant_type:'refresh_token',refresh_token:acc.r,client_id:acc.id}).finally(()=>fresh=null);
 async function call(m,p,b){if(!acc)throw err('again');if(hold>Date.now())throw err('busy');if(!tok||Date.now()>till)await renew();const go=()=>http(m,'https://api.spotify.com/v1/'+p,tok,b?JSON.stringify(b).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')):'');
  let r=await go();if(r.st==401){await renew();r=await go()}if(r.st>=200&&r.st<300)return r.j;
  if(r.st==429){hold=Date.now()+Math.min(r.wait||30,3600)*1000;throw err('busy')}const w=r.j?.error?.reason||'',x=r.j?.error?.message||'';throw err(w=='PREMIUM_REQUIRED'||/premium/i.test(x)?'premium':w=='NO_ACTIVE_DEVICE'?'device':r.st==403?'closed':r.st==404?'none':'other',x||String(r.st))}
 async function connect(id){const v=rnd(48),state=rnd(16),ch=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));door?.stop();let back='';
  const d=door=Psh(NET+PSH_LOOP,{line:l=>{if(l[0]!='L')return;back=`http://127.0.0.1:${+l.slice(1)}/callback`;Launcher.web('https://accounts.spotify.com/authorize?'+form({client_id:id,response_type:'code',redirect_uri:back,scope:SCOPE,state,code_challenge_method:'S256',code_challenge:ch}))}});
  try{const q=new URLSearchParams(await d.ask('login',[state,t('Done. You can go back to the Desktop Manager.').replace(/[<>&]/g,'')],310000));if(q.get('state')!=state||!q.get('code'))throw err('refused');await token({grant_type:'authorization_code',code:q.get('code'),redirect_uri:back,client_id:id,code_verifier:v})}finally{if(door==d)door=null;d.stop()}}
 /* one shape for everything: a song {n,a,u,d}, a list {n,s,u,k,own} */
 const names=l=>(l||[]).map(a=>a.name).join(', '),song=x=>x&&x.uri&&x.name?{n:x.name,a:names(x.artists)||x.show?.name||'',u:x.uri,d:x.duration_ms||0}:null,ok=l=>(l||[]).filter(Boolean);
 const list=x=>x&&{n:x.name,s:x.owner?.display_name||'',u:x.uri,k:'playlist',own:x.owner?.id==me||!!x.collaborative},album=x=>x&&{n:x.name,s:names(x.artists),u:x.uri,k:'album'},artist=x=>x&&{n:x.name,s:'',u:x.uri,k:'artist'};
 const who=async()=>me||=(await call('GET','me')).id,idOf=u=>u.split(':')[2],page=(r,f)=>({l:ok((r.items||[]).map(f)),next:!!r.next,off:(r.offset||0)+(r.items||[]).length});
 return{
  get on(){return!!acc},redirect:REDIRECT,script:()=>PSH_BASE+NET+PSH_LOOP,connect,cancel(){door?.stop()},forget,stop(){net?.stop();door?.stop()},
  async lists(off=0){await who();return page(await call('GET','me/playlists?limit=50&offset='+off),list)},
  albums:async(off=0)=>page(await call('GET','me/albums?limit=50&offset='+off),x=>album(x.album)),
  async artists(){const r=(await call('GET','me/following?type=artist&limit=50')).artists;return{l:ok(r.items.map(artist)),next:false}},
  async recent(){const s=new Set();return{l:ok((await call('GET','me/player/recently-played?limit=30')).items.map(x=>song(x.track))).filter(x=>!s.has(x.u)&&s.add(x.u)).slice(0,15)}},
  async songs(c,off=0){if(c.u=='liked')return page(await call('GET','me/tracks?limit=50&offset='+off),x=>song(x.track));const id=idOf(c.u);
   if(c.k=='playlist')return page(await call('GET',`playlists/${id}/items?limit=50&offset=${off}`),x=>song(x.item||x.track));
   if(c.k=='album')return page(await call('GET',`albums/${id}/tracks?limit=50&offset=${off}`),song);
   const r=await call('GET','search?type=track&limit=10&q='+encodeURIComponent(`artist:"${c.n.replace(/"/g,'')}"`));return{l:ok(r.tracks.items.map(song)),next:false}},
  async search(q){await who();const r=await call('GET','search?type=track,playlist,album,artist&limit=10&q='+encodeURIComponent(q));return{songs:ok(r.tracks?.items.map(song)),playlist:ok(r.playlists?.items.map(list)),album:ok(r.albums?.items.map(album)),artist:ok(r.artists?.items.map(artist))}},
  /* starts in the Spotify program of this computer; when it does not run, it is started without coming to the front */
  async play(b){const pc=async()=>{const l=(await call('GET','me/player/devices')).devices||[];return(l.find(d=>d.type=='Computer'&&d.is_active)||l.find(d=>d.type=='Computer'))?.id};
   let id=await pc();if(!id){await WinApp.spotify();for(let i=0;i<10&&!id;i++){await new Promise(r=>setTimeout(r,1500));id=await pc()}}if(!id)throw err('device');await call('PUT','me/player/play?device_id='+encodeURIComponent(id),b)}}
})();

const Music=(()=>{
 /* S = song, N = Spotify plays nothing. One command on each line that comes in */
 const PS=String.raw`Add-Type -AssemblyName System.Runtime.WindowsRuntime;
$null=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime];
$null=[Windows.Media.MediaPlaybackAutoRepeatMode,Windows.Media,ContentType=WindowsRuntime];
$at=@([System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -match '^IAsyncOperation.1$'})[0];
function Wait1($o,$t){$k=$at.MakeGenericMethod($t).Invoke($null,@($o));if(-not $k.Wait(5000)){throw 'slow'};$k.Result};
$mt=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager];$pt=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties];
$m=Wait1 ($mt::RequestAsync()) $mt;
function Sess{foreach($s in $m.GetSessions()){if($s.SourceAppUserModelId -match 'spotify'){return $s}};$null};
function One($x){[string]$x -replace '[\x00-\x1f]',' '};
$was='-';
function Look{$s=Sess;if(-not $s){if($script:was -ne 'N'){$script:was='N';Say 'N'};return};
$p=Wait1 ($s.TryGetMediaPropertiesAsync()) $pt;$b=$s.GetPlaybackInfo();$l=$s.GetTimelineProperties();
$pos=$l.Position.TotalMilliseconds;$play=[int]$b.PlaybackStatus -eq 4;$up=$l.LastUpdatedTime;$k=(One $p.Title),(One $p.Artist),(One $p.AlbumTitle),$(if($play){1}else{0}),[int64]$l.EndTime.TotalMilliseconds,$(if($b.IsShuffleActive){1}else{0}),[int]$b.AutoRepeatMode;
$n=($k+@($up.Ticks)) -join $u;if($n -ne $script:was){$script:was=$n;if($play -and $up.Year -gt 2000){$pos+=([DateTimeOffset]::Now-$up).TotalMilliseconds};Say ('S'+(($k+@([int64]$pos)) -join $u))}};
function Cmd($a){$s=Sess;if(-not $s){return};$o=$null;switch($a[0]){'toggle'{$o=$s.TryTogglePlayPauseAsync()}'next'{$o=$s.TrySkipNextAsync()}'prev'{$o=$s.TrySkipPreviousAsync()}'seek'{$o=$s.TryChangePlaybackPositionAsync([int64]$a[1]*10000)}'shuffle'{$o=$s.TryChangeShuffleActiveAsync($a[1] -eq '1')}'repeat'{$o=$s.TryChangeAutoRepeatModeAsync([Windows.Media.MediaPlaybackAutoRepeatMode][int]$a[1])}};if($o){if(-not (Wait1 $o ([bool]))){Say 'F'}}};
Say 'READY';$r=New-Object IO.StreamReader([Console]::OpenStandardInput());$t=$r.ReadLineAsync();
while($true){try{Look}catch{};if($t.Wait(900)){$l=$t.Result;if($null -eq $l){break};try{Cmd @($l.Split([char]31))}catch{Say 'F'};$t=$r.ReadLineAsync();Start-Sleep -Milliseconds 120}}`;

 let st='off',now=null,tab='home',full=false,over=false,q='',proc=null,tries=0,later=0,opened=[],lib='playlist',joining=false;
 const wide=()=>innerWidth>=900,shown=()=>wide()?S.sp:over,isDemo=()=>!WinApp.on,key=s=>s.n+'\x1f'+s.a;
 const pos=()=>now?Math.min(now.dur||0,now.pos+(now.play?Date.now()-now.at:0)):0,mmss=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

 /* ---- the samples of a browser: made-up songs and lists, no sound ---- */
 const Demo=(()=>{const hu=()=>S.lang=='hu',R=[['Éjszakai fények','Night lights','Minta Zenekar',202],['Tengerpart','Seaside','Kék Óra',187],['Hegyek felett','Over the mountains','Minta Zenekar',231],['Lassú reggel','Slow morning','Napsugár',164],['Neon','Neon','Városi Zaj',198],['Utolsó villamos','Last tram','Városi Zaj',215],['Esőcseppek','Raindrops','Kék Óra',176],['Nyári szél','Summer wind','Napsugár',208],['Hazafelé','On the way home','Minta Zenekar',243],['Csillagpor','Stardust','Kék Óra',192],['Futás','Running','Városi Zaj',171],['Kávé után','After coffee','Napsugár',159]];
  const so=i=>({n:R[i][hu()?0:1],a:R[i][2],u:'demo:'+i,d:R[i][3]*1000}),L=[['Edzés','Workout',[4,10,5,7,2]],['Esti nyugi','Quiet evening',[0,6,9,3,1]],['Autózás','Driving',[2,8,5,4,7,0]],['Tanulás','Studying',[6,3,11,9]],['Buli','Party',[10,4,5,7]],['Kedvencek 2026','Best of 2026',[0,1,2,3,4,5,6,7,8,9]]];
  const ls=()=>L.map((x,i)=>({n:x[hu()?0:1],s:'Norbi',u:'dl:'+i,k:'playlist',own:true})),ar=()=>[...new Set(R.map(r=>r[2]))].map(n=>({n,s:'',u:'da:'+n,k:'artist'})),al=()=>ar().slice(0,3).map(a=>({n:a.n+(hu()?': Első album':': First album'),s:a.n,u:'db:'+a.n,k:'album'})),P=l=>({l,next:false});
  const songs=async c=>P(c.u=='liked'?[0,3,6,8,10,1].map(so):c.k=='playlist'?L[+c.u.slice(3)][2].map(so):R.map((_,i)=>so(i)).filter(x=>x.a==c.u.slice(3)));
  return{on:true,so,lists:async()=>P(ls()),albums:async()=>P(al()),artists:async()=>P(ar()),recent:async()=>P([1,4,8,0,6,11,2].map(so)),songs,search:async q=>{const m=x=>fold(x.n+' '+(x.a||x.s||'')).includes(fold(q));return{songs:R.map((_,i)=>so(i)).filter(m),playlist:ls().filter(m),album:al().filter(m),artist:ar().filter(m)}}}})();
 let queue=[0,1,2,3,4].map(Demo.so),qi=0;const dset=(i,play)=>{qi=(i+queue.length)%queue.length;const x=queue[qi];now={n:x.n,a:x.a,al:'',dur:x.d,play,pos:0,at:Date.now(),sh:now?.sh||false,rep:now?.rep||0}};
 const src=()=>isDemo()?Demo:SpApi;

 /* ---- what plays now ---- */
 function line(l){if(l=='N'){st='idle';now=null;full=false;return calm(draw)}if(l=='F'){say(t('Spotify did not accept this.'));return}
  if(l[0]!='S')return;const[n,a,al,p,dur,sh,rep,ps]=l.slice(1).split('\x1f');if(!n)return;now={n,a,al,play:p=='1',dur:+dur,sh:sh=='1',rep:+rep,pos:clamp(+ps,0,+dur||0),at:Date.now()};st='ok';calm(draw)}
 function sync(){const want=WinApp.on&&S.sp&&WinApp.perm=='granted';if(!want){if(proc){const p=proc;proc=null;p.stop()}if(WinApp.on){st=WinApp.perm=='granted'?'off':'perm';now=null}return}
  if(proc||later||st=='fail')return;st='wait';let t0=Date.now();const p=proc=Psh(PS,{line:l=>{if(proc==p){tries=0;line(l)}},gone:()=>{if(proc!=p)return;proc=null;now=null;if(Date.now()-t0<60000)tries++;else tries=0;if(tries>2){st='fail';return calm(draw)}later=setTimeout(()=>{later=0;sync()},1500*tries+500)}});
  p.start().then(()=>{if(proc==p&&st=='wait'){st='idle';calm(draw)}},()=>{})}
 function cmd(c,v){if(!now)return;const p=pos();if(c=='toggle'){now.pos=p;now.at=Date.now();now.play=!now.play}else if(c=='seek'){now.pos=v;now.at=Date.now()}else if(c=='shuffle')now.sh=v;else if(c=='repeat')now.rep=v;
  else if(isDemo())c=='next'?dset(now.sh?qi+2:qi+1,now.play):p>3000?(now.pos=0,now.at=Date.now()):dset(qi-1,now.play);
  if(!isDemo()&&proc?.on)proc.raw([c,v===true?1:v===false?0:v??''].join('\x1f'));draw()}

 /* ---- what the account holds: read once, then remembered for ten minutes ---- */
 const box=new Map(),WHY={again:'Sign in to Spotify again.',busy:'Spotify asks for a short break. Try again a little later.',premium:'Spotify allows this only with Premium.',device:'The Spotify program did not start on this computer.',closed:'Spotify gives out the songs of your own playlists only. You can still play it.',none:'Spotify can’t find this any more.',client:'Spotify does not know this Client ID.',refused:'The sign-in was cancelled.',slow:'There was no answer in time.',ended:'There was no answer in time.',perm:'Starting programs is not allowed yet.',port:'The sign-in could not start on this computer.',missing:'Spotify is not installed on this computer.'};
 const why=e=>t(WHY[e?.code]||'Spotify did not answer.')+(!WHY[e?.code]&&e?.message?' '+String(e.message).slice(0,140):'');
 function data(k,get_){const b=box.get(k);if(b&&(b.busy||Date.now()-b.at<(b.e?3e4:6e5)))return b;const n={l:b?.l||[],r:b?.r,at:Date.now(),busy:true,e:''};box.set(k,n);if(box.size>60)box.delete(box.keys().next().value);
  get_().then(r=>{n.r=r;n.l=r.l||[];n.next=r.next;n.off=r.off},e=>{n.e=why(e);n.code=e.code}).finally(()=>{n.busy=false;if(box.get(k)==n)calm(draw)});return n}
 async function more(k,get_){const b=box.get(k);if(!b||b.busy)return;b.busy=true;draw();try{const r=await get_(b.off);b.l=[...b.l,...r.l];b.next=r.next;b.off=r.off}catch(e){say(why(e))}b.busy=false;draw()}
 let pend='';async function play(b,x){if(isDemo())return;pend=x;draw();try{await SpApi.play(b)}catch(e){say(why(e))}pend='';draw()}
 /* a song starts inside its list, so the next ones follow it */
 function start(k,i){const b=box.get(k),c=opened.at(-1),l=k.startsWith('q:')?b.r.songs:b.l,x=l[i];if(!x)return;if(isDemo()){queue=l;dset(i,true);return draw()}
  play(c&&k=='c:'+c.u&&/^(playlist|album)$/.test(c.k)?{context_uri:c.u,offset:{uri:x.u}}:{uris:l.slice(i,i+100).map(s=>s.u)},x.u)}
 function all(){const c=opened.at(-1),b=box.get('c:'+c.u);if(isDemo()||c.u=='liked'){if(b?.l.length)start('c:'+c.u,0);return}play({context_uri:c.u},c.u)}

 /* ---- connecting the account ---- */
 function join(){const s=(n,h)=>`<li>${h}</li>`;ask({title:t('Connect Spotify'),wide:1,ok:t('Sign in'),fields:[{type:'raw',html:`<ol class="steps">${s(1,`${esc(t('Open the developer page of Spotify, sign in, and choose Create app. The name can be anything.'))}<br><button data-act="spdev">${ic('globe')}${t('Open the page')}</button>`)}${s(2,`${esc(t('Paste this as Redirect URI, and tick Web API:'))}<br><button data-act="spcopy">${ic('copy')}<span class="cut">${SpApi.redirect}</span></button>`)}${s(3,esc(t('Save it, copy the Client ID, and paste it below.')))}</ol>`},{k:'id',label:'Client ID',v:parse(get('dm-spid'))||'',attr:'autocomplete="off" spellcheck="false"',help:t('Spotify needs a Premium account for this. The Client Secret is not needed; never give it to anyone.')}],
   save:v=>{if(!/^[0-9a-f]{32}$/i.test(v.id))return t('The Client ID is 32 letters and numbers.');put('dm-spid',JSON.stringify(v.id));form.after=()=>login(v.id);return null}})}
 async function login(id){joining=true;draw();try{await SpApi.connect(id);box.clear();say(t('Spotify is connected'))}catch(e){if(e.code!='ended')say(why(e))}joining=false;draw()}

 /* ---- the panel ---- */
 const SG={play:'M8 5.5v13l11-6.500z',pause:'M7.500 5.500h3.200v13H7.500zM13.300 5.500h3.200v13h-3.200z',next:'M6 6v12l9-6zM16 6h2.400v12H16z',prev:'M18 6v12l-9-6zM5.600 6H8v12H5.600z'},sg=n=>`<svg class="sg" viewBox="0 0 24 24" aria-hidden="true"><path d="${SG[n]}"/></svg>`;
 const songs=(k,l)=>l.map((x,i)=>{const on=now&&fold(now.n)==fold(x.n)&&fold(x.a).startsWith(fold(now.a).split(/[,;]/)[0]);return`<button class="sr${on?' on':''}" data-act="spplay" data-v="${esc(k)}" data-n="${i}"><span class="two"><b class="cut">${esc(x.n)}</b><span class="mute small cut">${esc(x.a)}</span></span><span class="mute small">${pend==x.u?'…':mmss(x.d)}</span></button>`}).join('');
 const KIND={playlist:'Playlist',album:'Album',artist:'Artist'},rows=(k,l)=>l.map((x,i)=>`<button class="sr" data-act="spin" data-v="${esc(k)}" data-n="${i}"><span class="two"><b class="cut">${esc(x.n)}</b><span class="mute small cut">${t(KIND[x.k])}${x.s?' · '+esc(x.s):''}</span></span>${ic('right')}</button>`).join('');
 const state=(b,e)=>b.e?`<p class="mute small">${esc(b.e)}</p>${/again|closed/.test(b.code)?'':`<button data-act="spagain">${ic('restart')}${t('Try again')}</button>`}`:b.busy&&!b.l.length?`<p class="mute small">${t('Loading…')}</p>`:b.l.length?'':`<p class="mute small">${t(e)}</p>`;
 const moreB=(b,k)=>b.next?`<button class="smore" data-act="spmore" data-v="${esc(k)}">${t(b.busy?'Loading…':'Show more')}</button>`:'';
 const LIKED=()=>({n:t('Liked songs'),s:'',u:'liked',k:'playlist',own:true}),GET={playlist:o=>src().lists(o),album:o=>src().albums(o),artist:()=>src().artists()},fetchOf=k=>k.startsWith('l:')?GET[k.slice(2)]:o=>src().songs(opened.at(-1),o);
 const hello=()=>{const h=new Date().getHours();return t(h<5?'Good night':h<11?'Good morning':h<18?'Good afternoon':'Good evening')},closeB=()=>btn('spot','x',t('Hide the Spotify panel'));
 const off=()=>`<div class="spadd"><b>${t('Connect Spotify')}</b><p class="small">${t('Your playlists, liked songs and the search then appear here, and songs start from here.')}</p>${joining?`<p class="small">${t('Finish the sign-in in your browser.')}</p><button data-act="spcancel">${t('Cancel')}</button>`:st=='perm'?`<p class="small">${t('To control Spotify, allow starting programs.')}</p>`:`<button class="p" data-act="spjoin">${t('Connect')}</button>`}</div>`;
 const P={
  home(){const l=data('l:playlist',GET.playlist),r=data('recent',()=>src().recent());return`<h2>${t('Your playlists')}</h2><div class="spg"><button data-act="spliked"><b>${t('Liked songs')}</b></button>${l.l.slice(0,7).map((x,i)=>`<button data-act="spin" data-v="l:playlist" data-n="${i}"><b>${esc(x.n)}</b></button>`).join('')}</div>${l.e?state(l):''}<h2>${t('Played recently')}</h2><div>${songs('recent',r.l)}${state(r,'The songs you play in Spotify appear here.')}</div>`},
  search(){const k='q:'+fold(q.trim()),b=q.trim().length>1?box.get(k):null,r=b?.r,g=(n,h)=>h?`<h2>${t(n)}</h2><div>${h}</div>`:'';return`<div class="spq"><input data-spq type="search" value="${esc(q)}" placeholder="${t('What do you want to listen to?')}" aria-label="${t('Search in Spotify')}"></div><div class="res">${results_(b,k,r,g)}</div>`},
  lib(){const k='l:'+lib,b=data(k,GET[lib]);return`<div class="seg">${[['playlist','Playlists'],['album','Albums'],['artist','Artists']].map(([v,n])=>`<button data-act="splib" data-v="${v}" aria-pressed="${v==lib}">${t(n)}</button>`).join('')}</div><div>${lib=='playlist'?`<button class="sr" data-act="spliked"><span class="two"><b>${t('Liked songs')}</b><span class="mute small">${t('Playlist')}</span></span>${ic('right')}</button>`:''}${rows(k,b.l)}${state(b,'Nothing here yet.')}${moreB(b,k)}</div>${isDemo()?'':`<button class="smore" data-act="spleave">${t('Disconnect Spotify')}</button>`}`}};
 const results_=(b,k,r,g)=>!b?`<p class="mute small">${t('Songs, playlists, albums and artists appear here as you type.')}</p>`:b.e?state(b):!r?`<p class="mute small">${t('Searching…')}</p>`:g('Songs',songs(k,r.songs))+['artist','album','playlist'].map(x=>g({artist:'Artists',album:'Albums',playlist:'Playlists'}[x],rows(k+'\x1f'+x,r[x]))).join('')||none(t('Nothing matches. Try fewer letters.'));
 const inside=c=>{const k='c:'+c.u,b=data(k,()=>src().songs(c));return`<div class="ch"><h1>${esc(c.n)}</h1><p class="mute small">${t(KIND[c.k])}${c.s?' · '+esc(c.s):''}</p><button class="p" data-act="spall">${sg('play')}${t('Play')}</button></div><div>${songs(k,b.l)}${state(b,'There are no songs in it.')}${moreB(b,k)}</div>`};
 const note=()=>isDemo()?t('Sample without sound. In the Windows app your own Spotify plays here.'):{perm:t('To control Spotify, allow starting programs.'),wait:t('Looking for Spotify…'),fail:t('Windows did not give access to the music.'),idle:SpApi.on?t('Nothing is playing. Choose a song above.'):t('Nothing is playing now.')}[st]||'';
 function mini(){if(!now){const a=st=='perm'?[WinApp.perm=='denied'?'wman':'wallow',WinApp.perm=='denied'?'Permissions':'Allow']:st=='fail'?['spretry','Try again']:null;return`<div class="mini none"><span class="small grow">${note()}</span>${a?`<button class="p" data-act="${a[0]}">${t(a[1])}</button>`:''}</div>`}
  return`<div class="mini"><button class="mo" data-act="spfull" aria-label="${esc(t('Now playing')+': '+now.n+', '+now.a)}"><span class="two"><b class="cut">${esc(now.n)}</b><span class="mute small cut">${esc(now.a)}</span></span></button>${btn('sptoggle','x',t(now.play?'Pause':'Play')).replace(/<svg.*<\/svg>/,sg(now.play?'pause':'play'))}${btn('spnext','x',t('Next')).replace(/<svg.*<\/svg>/,sg('next'))}<i class="ml"><i data-spb></i></i></div>`}
 const big=()=>{const b=(a,s,n,c='')=>`<button class="ic ${c}" data-act="${a}" aria-label="${t(n)}">${s}</button>`;return`<div class="now"><div class="sph">${btn('spfull','down',t('Back'))}<span class="small grow cut">${t('Now playing')}</span>${closeB()}</div><div class="nt"><b>${esc(now.n)}</b><span class="mute">${esc(now.a)}</span>${now.al?`<span class="mute small">${esc(now.al)}</span>`:''}</div><div class="sk"><input type="range" data-spk min="0" max="${now.dur||1}" step="1000" value="${pos()}" ${now.dur?'':'disabled'} aria-label="${t('Position in the song')}"><div class="small mute"><span data-spt>${mmss(pos())}</span><span>${mmss(now.dur)}</span></div></div><div class="ctl">${b('spshuf',ic('shuf'),'Shuffle',now.sh?'act':'')}${b('spprev',sg('prev'),'Previous')}${b('sptoggle',sg(now.play?'pause':'play'),now.play?'Pause':'Play','go')}${b('spnext',sg('next'),'Next')}${b('sprep',ic('rep'),now.rep==1?'Repeat this song':'Repeat',now.rep?'act':'').replace('</button>',now.rep==1?'<b class="one">1</b></button>':'</button>')}</div>${isDemo()?`<p class="small mute">${note()}</p>`:''}</div>`};
 function draw(){const e=$('sp');if(isDemo()&&!now)dset(0,false);const on=shown();e.hidden=!on;$('os').dataset.sp=on&&wide()?S.spside:'';root.classList.toggle('spr',on&&wide()&&S.spside=='right');root.classList.toggle('spl',on&&wide()&&S.spside=='left');e.setAttribute('aria-label','Spotify');
  const b=$('bar').querySelector('.mus');if(b)b.setAttribute('aria-pressed',on);if(!on)return;if(full&&!now)full=false;
  const c=src().on&&opened.at(-1),nav=[['home','home','Home'],['search','search','Search'],['lib','book','Library']],head=c?`<div class="sph">${btn('spback','left',t('Back'))}<span class="grow"></span>${closeB()}</div>`:`<div class="sph"><h1>${tab=='home'?hello():t(tab=='search'?'Search':'Your library')}</h1>${closeB()}</div>`;
  keep(e.firstElementChild,full?big():`<div class="spv" data-scroll>${head}${!src().on?off():c?inside(c):P[tab]()}</div>${isDemo()?`<p class="small mute sn">${note()}</p>`:''}${mini()}<nav class="spn">${nav.map(([k,i,n])=>`<button data-act="sptab" data-v="${k}" ${tab==k?'aria-current="page"':''}>${ic(i)}<span>${t(n)}</span></button>`).join('')}</nav>`);tick();Glass.soon(true)}
 let hold=false;function tick(){if(!now||$('sp').hidden)return;const p=pos(),e=$('sp');if(isDemo()&&now.play&&now.dur&&p>=now.dur)return now.rep==1?cmd('seek',0):cmd('next');const b=e.querySelector('[data-spb]'),r=e.querySelector('[data-spk]'),x=e.querySelector('[data-spt]'),f=now.dur?p/now.dur*100:0;if(b)b.style.width=f+'%';if(r&&!hold){r.value=p;r.style.setProperty('--f',f+'%');if(x)x.textContent=mmss(p)}}
 setInterval(()=>{if(!document.hidden)tick()},500);
 let tq=0;function find_(){clearTimeout(tq);const s=q.trim();tq=setTimeout(()=>{if(s.length>1&&src().on)data('q:'+fold(s),()=>src().search(s));draw()},s?450:0)}
 document.addEventListener('input',e=>{const d=e.target.dataset;if(d?.spk!=null){hold=true;const v=+e.target.value;e.target.style.setProperty('--f',v/(now?.dur||1)*100+'%');$('sp').querySelector('[data-spt]').textContent=mmss(v)}else if(d?.spq!=null){q=e.target.value;find_()}});
 document.addEventListener('change',e=>{if(e.target.dataset?.spk!=null){hold=false;cmd('seek',+e.target.value)}});
 window.addEventListener('resize',()=>draw());
 function toggle(){if(!wide()){over=!over;closePanels();return draw()}S.sp=!S.sp;save();sync();refresh()}
 const topped=()=>{draw();const v=$('sp').querySelector('.spv');if(v)v.scrollTop=0},enter=c=>{if(!src().on)return;opened.push(c);topped()};
 const acts={spot:toggle,sptab(e){tab=e.dataset.v;opened=[];topped()},spfull(){full=!full;draw();anim($('sp').firstElementChild,[{opacity:.3,transform:'translateY(24px)'},{opacity:1,transform:'none'}],200)},sptoggle:()=>cmd('toggle'),spnext:()=>cmd('next'),spprev:()=>cmd('prev'),spshuf:()=>cmd('shuffle',!now?.sh),sprep:()=>cmd('repeat',{0:2,2:1,1:0}[now?.rep||0]),
  spplay:e=>start(e.dataset.v,+e.dataset.n),spin(e){const[k,x]=e.dataset.v.split('\x1f'),b=box.get(k),c=(x?b?.r?.[x]:b?.l)?.[+e.dataset.n];if(c)enter(c)},spliked:()=>enter(LIKED()),spback(){opened.pop();topped()},spall:all,splib(e){lib=e.dataset.v;topped()},spmore:e=>more(e.dataset.v,fetchOf(e.dataset.v)),spagain(){for(const[k,b]of box)if(b.e)box.delete(k);if(tab=='search'&&!opened.length)find_();draw()},
  spjoin:join,spcancel:()=>SpApi.cancel(),spdev:()=>Launcher.web('https://developer.spotify.com/dashboard'),async spcopy(e){await copy(SpApi.redirect);const s=e.querySelector('span');if(s)s.textContent=t('Copied')},spleave:()=>ask({title:t('Disconnect Spotify?'),note:t('The sign-in is removed from this computer. You can connect again any time.'),ok:t('Disconnect'),save:()=>{forget();return null}}),spretry(){tries=0;st='off';sync();draw()}};
 function forget(){SpApi.forget();box.clear();opened=[];draw()}
 return{draw,sync,acts,forget,script:()=>PSH_BASE+PS,line,get state(){return st},get now(){return now}}
})();
