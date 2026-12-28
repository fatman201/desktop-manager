'use strict';
/* =====================================================================
   MUSIC: the Spotify panel at the side, laid out like the phone app.

   In the Windows app it shows and controls what the installed Spotify
   program plays, through the media controls of Windows (the same ones the
   keyboard's play button uses). So it needs no sign-in and works with a
   free account too. Windows tells only what is playing: playlists and
   search open in Spotify itself. In a browser a sample shows the look,
   without sound; links there open open.spotify.com.
   ===================================================================== */
const Music=(()=>{
 /* S = song, C = its cover, N = Spotify plays nothing. Then one command on each line that comes in */
 const PS=String.raw`Add-Type -AssemblyName System.Runtime.WindowsRuntime;
$null=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime];
$null=[Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime];
$null=[Windows.Media.MediaPlaybackAutoRepeatMode,Windows.Media,ContentType=WindowsRuntime];
$at=@([System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -match '^IAsyncOperation.1$'})[0];
$rd=@([System.IO.WindowsRuntimeStreamExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsStreamForRead' -and $_.GetParameters().Count -eq 1})[0];
function Wait1($o,$t){$k=$at.MakeGenericMethod($t).Invoke($null,@($o));if(-not $k.Wait(5000)){throw 'slow'};$k.Result};
$mt=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager];$pt=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties];
$m=Wait1 ($mt::RequestAsync()) $mt;
function Sess{foreach($s in $m.GetSessions()){if($s.SourceAppUserModelId -match 'spotify'){return $s}};$null};
function One($x){[string]$x -replace '[\x00-\x1f]',' '};
function Cover($p){try{if(-not $p.Thumbnail){return ''};$w=Wait1 ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType]);$i=$rd.Invoke($null,@($w));$b=New-Object IO.MemoryStream;$i.CopyTo($b);$i.Dispose();if($b.Length -gt 3000000){return ''};[Convert]::ToBase64String($b.ToArray())}catch{''}};
$was='-';$song='-';$pic='-';$again=0;
function Look{$s=Sess;if(-not $s){if($script:was -ne 'N'){$script:was='N';$script:song='-';Say 'N'};return};
$p=Wait1 ($s.TryGetMediaPropertiesAsync()) $pt;$b=$s.GetPlaybackInfo();$l=$s.GetTimelineProperties();
$pos=$l.Position.TotalMilliseconds;$play=[int]$b.PlaybackStatus -eq 4;$up=$l.LastUpdatedTime;$k=(One $p.Title),(One $p.Artist),(One $p.AlbumTitle),$(if($play){1}else{0}),[int64]$l.EndTime.TotalMilliseconds,$(if($b.IsShuffleActive){1}else{0}),[int]$b.AutoRepeatMode;
$n=($k+@($up.Ticks)) -join $u;if($n -ne $script:was){$script:was=$n;if($play -and $up.Year -gt 2000){$pos+=([DateTimeOffset]::Now-$up).TotalMilliseconds};Say ('S'+(($k+@([int64]$pos)) -join $u))};
$g=$k[0]+$u+$k[1];if($g -ne $script:song){$script:song=$g;$script:again=4};
if($script:again -gt 0){$script:again--;$c=Cover $p;if($c -and $c -ne $script:pic){$script:pic=$c;Say ('C'+$g+$u+$c)}elseif($c -and $script:again -eq 3){Say ('C'+$g+$u+$c)}}};
function Cmd($a){$s=Sess;if(-not $s){return};$o=$null;switch($a[0]){'toggle'{$o=$s.TryTogglePlayPauseAsync()}'next'{$o=$s.TrySkipNextAsync()}'prev'{$o=$s.TrySkipPreviousAsync()}'seek'{$o=$s.TryChangePlaybackPositionAsync([int64]$a[1]*10000)}'shuffle'{$o=$s.TryChangeShuffleActiveAsync($a[1] -eq '1')}'repeat'{$o=$s.TryChangeAutoRepeatModeAsync([Windows.Media.MediaPlaybackAutoRepeatMode][int]$a[1])}};if($o){if(-not (Wait1 $o ([bool]))){Say 'F'}}};
Say 'READY';$r=New-Object IO.StreamReader([Console]::OpenStandardInput());$t=$r.ReadLineAsync();
while($true){try{Look}catch{};if($t.Wait(900)){$l=$t.Result;if($null -eq $l){break};try{Cmd @($l.Split([char]31))}catch{Say 'F'};$t=$r.ReadLineAsync();Start-Sleep -Milliseconds 120}}`;

 let st='off',now=null,tab='home',full=false,over=false,q='',proc=null,tries=0,later=0;const covers=new Map();
 const wide=()=>innerWidth>=900,shown=()=>wide()?S.sp:over,key=s=>s.n+'\x1f'+s.a;
 const pos=()=>now?Math.min(now.dur||0,now.pos+(now.play?Date.now()-now.at:0)):0,mmss=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

 /* ---- the sample for a browser: made-up songs, drawn covers, no sound ---- */
 const art=(a,b,k)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${a} 75% 58%)"/><stop offset="1" stop-color="hsl(${b} 70% 24%)"/></linearGradient><path fill="url(#g)" d="M0 0h300v300H0z"/>${[`<circle cx="205" cy="105" r="58" fill="#fff" opacity=".85"/><path d="M0 205q75-60 150 0t150 0v95H0z" fill="hsl(${b} 60% 16%)"/>`,`<g fill="none" stroke="#fff" stroke-width="13" opacity=".8"><circle cx="150" cy="150" r="34"/><circle cx="150" cy="150" r="72" opacity=".6"/><circle cx="150" cy="150" r="112" opacity=".3"/></g>`,`<path d="M0 300L110 80l70 130 45-70 75 160z" fill="#fff" opacity=".8"/><path d="M0 300l75-90 85 90z" fill="hsl(${b} 60% 18%)"/>`][k]}</svg>`);
 const demo=[['Éjszakai fények','Night lights','Minta Zenekar','Sample Band',202000,205,250,0],['Tengerpart','Seaside','Kék Óra','Blue Hour',187000,175,215,1],['Hegyek felett','Over the mountains','Minta Zenekar','Sample Band',231000,265,235,2],['Lassú reggel','Slow morning','Napsugár','Sunbeam',164000,30,335,0],['Neon','Neon','Város','The City',198000,320,260,1]].map(([a,b,c,d,dur,x,y,k])=>({hu:[a,c],en:[b,d],dur,c:art(x,y,k)}));
 let di=0;const dsong=i=>{const x=demo[i],[n,a]=x[S.lang]||x.hu;covers.set(n+'\x1f'+a,x.c);return{n,a,al:t('Sample album'),dur:x.dur}};
 const dset=(i,play)=>{di=(i+demo.length)%demo.length;now={...dsong(di),play,pos:0,at:Date.now(),sh:now?.sh||false,rep:now?.rep||0}};
 const isDemo=()=>!WinApp.on;

 /* ---- the real one ---- */
 function line(l){if(l=='N'){st='idle';now=null;full=false;return calm(draw)}if(l=='F'){say(t('Spotify did not accept this.'));return}
  const f=l.slice(1).split('\x1f');if(l[0]=='S'){const[n,a,al,p,dur,sh,rep,ps]=f;if(!n)return;const o=now;now={n,a,al,play:p=='1',dur:+dur,sh:sh=='1',rep:+rep,pos:clamp(+ps,0,+dur||0),at:Date.now()};st='ok';if(!o||key(o)!=key(now))remember();calm(draw)}
  else if(l[0]=='C'){const c=f[2];if(!/^[A-Za-z0-9+/=]+$/.test(c))return;const k=f[0]+'\x1f'+f[1];covers.set(k,`data:image/${c.startsWith('/9j')?'jpeg':'png'};base64,${c}`);if(covers.size>40)covers.delete(covers.keys().next().value);tiny(k);calm(draw)}}
 /* the last songs, with a tiny cover, so that the first page has something to show */
 function remember(){const k=key(now),x=S.spr.find(r=>key(r)==k)||{id:uid(),n:now.n.slice(0,200),a:now.a.slice(0,200),c:''};S.spr=[x,...S.spr.filter(r=>r!=x)].slice(0,12);saveSoon()}
 async function tiny(k){const x=S.spr.find(r=>key(r)==k);if(!x||x.c)return;try{const i=new Image();i.src=covers.get(k);await i.decode();const c=document.createElement('canvas');c.width=c.height=96;const m=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-m)/2,(i.height-m)/2,m,m,0,0,96,96);x.c=c.toDataURL('image/jpeg',.72);saveSoon()}catch(e){}}
 function sync(){const want=WinApp.on&&S.sp&&WinApp.perm=='granted';if(!want){if(proc){const p=proc;proc=null;p.stop()}if(WinApp.on){st=WinApp.perm=='granted'?'off':'perm';now=null}return}
  if(proc||later||st=='fail')return;st='wait';let t0=Date.now();const p=proc=Psh(PS,{line:l=>{if(proc==p){tries=0;line(l)}},gone:()=>{if(proc!=p)return;proc=null;now=null;if(Date.now()-t0<60000)tries++;else tries=0;if(tries>2){st='fail';return calm(draw)}later=setTimeout(()=>{later=0;sync()},1500*tries+500)}});
  p.start().then(()=>{if(proc==p&&st=='wait'){st='idle';calm(draw)}},()=>{})}
 const tell=(...a)=>{if(!proc?.on)return;proc.raw(a.join('\x1f'))};

 /* ---- buttons ---- */
 function cmd(c,v){if(!now)return;const p=pos();if(isDemo()){if(c=='toggle'){now.pos=p;now.at=Date.now();now.play=!now.play}else if(c=='next')dset(now.sh?di+2:di+1,now.play);else if(c=='prev')p>3000?(now.pos=0,now.at=Date.now()):dset(di-1,now.play);else if(c=='seek'){now.pos=v;now.at=Date.now()}else if(c=='shuffle')now.sh=v;else now.rep=v;return draw()}
  if(c=='toggle'){now.pos=p;now.at=Date.now();now.play=!now.play}else if(c=='seek'){now.pos=v;now.at=Date.now()}else if(c=='shuffle')now.sh=v;else if(c=='repeat')now.rep=v;
  tell(c,v===true?1:v===false?0:v??'');draw()}
 /* a Spotify address: opened by the program, or by its website in a browser */
 const web=u=>{const[,k,...r]=u.split(':');return k=='search'?'https://open.spotify.com/search/'+r.join(':'):k=='collection'?'https://open.spotify.com/collection/tracks':k?`https://open.spotify.com/${k}/${r[0]}`:'https://open.spotify.com/'};
 async function go(u){if(!WinApp.on)return Launcher.web(web(u));try{await WinApp.openLink(u,'Spotify')}catch(e){if(e.code=='denied')return say(t('Starting programs is not allowed yet.'));Launcher.web(web(u))}}
 const link=s=>{s=String(s).trim();const m=/^spotify:(track|album|playlist|artist|show|episode):([A-Za-z0-9]{22})$/.exec(s)||/^(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|artist|show|episode)\/([A-Za-z0-9]{22})(?:[/?#]|$)/.exec(s);return m?`spotify:${m[1]}:${m[2]}`:''};
 const KIND={track:'Song',album:'Album',playlist:'Playlist',artist:'Artist',show:'Podcast',episode:'Episode'},kind=x=>t(KIND[x.u.split(':')[1]]);
 function edit(x){ask({title:t(x?'Edit':'Add from Spotify'),note:x?'':t('In Spotify choose Share, then Copy link, and paste it here.'),fields:[{k:'u',label:t('Spotify link'),v:x?.u||'',ph:'https://open.spotify.com/playlist/…'},{k:'n',label:t('Name'),v:x?.n||''}],save:v=>{const u=link(v.u);if(!u)return t('This is not a Spotify link.');if(!v.n)return t('Give it a name.');x?Object.assign(x,{u,n:v.n}):S.sps.push({id:uid(),u,n:v.n});form.after=draw},del:x&&(()=>del('sps',x.id,x.n))})}

 /* ---- the panel ---- */
 const SG={play:'M8 5.5v13l11-6.500z',pause:'M7.500 5.500h3.200v13H7.500zM13.300 5.500h3.200v13h-3.200z',next:'M6 6v12l9-6zM16 6h2.400v12H16z',prev:'M18 6v12l-9-6zM5.600 6H8v12H5.600z'},sg=n=>`<svg class="sg" viewBox="0 0 24 24" aria-hidden="true"><path d="${SG[n]}"/></svg>`;
 const pic_=(c,cls='')=>c?`<img class="${cls}" src="${esc(c)}" alt="">`:`<span class="nopic ${cls}">${ic('music')}</span>`;
 const recent=()=>isDemo()?demo.map((_,i)=>{const s=dsong(i);return{...s,c:demo[i].c,i}}):S.spr;
 const card=(r,i)=>`<button class="rc" data-act="${isDemo()?'spdemo':'spfind'}" data-v="${i}">${pic_(r.c)}<b class="cut">${esc(r.n)}</b><span class="mute cut">${esc(r.a)}</span></button>`;
 const row=x=>`<div class="item srow" data-id="${x.id}"><button class="t" data-act="spgo" data-v="${x.u}"><span class="nopic">${ic({track:'music',artist:'users',show:'chat',episode:'chat'}[x.u.split(':')[1]]||'list')}</span><span class="two"><b class="cut">${esc(x.n)}</b><span class="mute small">${kind(x)}</span></span></button>${btn('spedit','edit',t('Edit')+': '+x.n)}</div>`;
 const MOOD=[['Pop',0],['Rock',40],['Hip-hop',85],['Electronic',130],['Relaxing',175],['Workout',220],['Party',265],['Hungarian',310]];
 const hi=()=>{const h=new Date().getHours();return t(h<5?'Good night':h<11?'Good morning':h<18?'Good afternoon':'Good evening')};
 const P={
  home(){const r=recent();return`<div class="sph"><h1>${hi()}</h1>${btn('spot','x',t('Hide the Spotify panel'))}</div><div class="spg">${[['spotify:collection:tracks','heart','Liked songs'],['spotify:','music','Open Spotify']].map(([u,i,n])=>`<button data-act="spgo" data-v="${u}"><span class="nopic">${ic(i)}</span><b>${t(n)}</b></button>`).join('')}${S.sps.slice(0,6).map(x=>`<button data-act="spgo" data-v="${x.u}"><span class="nopic">${ic('list')}</span><b>${esc(x.n)}</b></button>`).join('')}</div><h2>${t('Played recently')}</h2>${r.length?`<div class="rcs">${r.map(card).join('')}</div>`:`<p class="mute small">${t('The songs you play in Spotify appear here.')}</p>`}${S.sps.length?'':`<div class="spadd"><p class="small">${t('Put your own playlists here, so one click opens them.')}</p><button class="p" data-act="spadd">${ic('plus')}${t('Add playlist')}</button></div>`}`},
  search(){return`<div class="sph"><h1>${t('Search')}</h1></div><div class="spq" data-enter="spsearch"><input data-spq type="search" value="${esc(q)}" placeholder="${t('What do you want to listen to?')}" aria-label="${t('Search in Spotify')}"><button class="p ic" data-act="spsearch" aria-label="${t('Search')}">${ic('search')}</button></div><p class="mute small">${t('The results open in Spotify.')}</p><h2>${t('Browse')}</h2><div class="moods">${MOOD.map(([n,h])=>`<button data-act="spmood" data-v="${n}" style="--m:${h}deg"><b>${t(n)}</b></button>`).join('')}</div>`},
  lib(){return`<div class="sph"><h1>${t('Your library')}</h1>${btn('spadd','plus',t('Add from Spotify'))}</div><div class="item srow"><button class="t" data-act="spgo" data-v="spotify:collection:tracks"><span class="nopic liked">${ic('heart')}</span><span class="two"><b>${t('Liked songs')}</b><span class="mute small">${t('Playlist')}</span></span></button></div>${S.sps.map(row).join('')}${S.sps.length?'':`<p class="mute small">${t('Add playlists, albums or artists with their Spotify link.')}</p>`}`}};
 const cover=()=>now&&(covers.get(key(now))||S.spr.find(r=>key(r)==key(now))?.c)||'';
 const note=()=>isDemo()?t('Sample without sound. In the Windows app your own Spotify plays here.'):{perm:t('To control Spotify, allow starting programs.'),wait:t('Looking for Spotify…'),fail:t('Windows did not give access to the music.'),idle:t('Nothing is playing. Start a song in Spotify.')}[st]||'';
 function mini(){if(!now){const a=st=='perm'?[WinApp.perm=='denied'?'wman':'wallow',WinApp.perm=='denied'?'Permissions':'Allow']:st=='fail'?['spretry','Try again']:st=='idle'?['spstart','Open Spotify']:null;return`<div class="mini none"><span class="small grow">${note()}</span>${a?`<button class="p" data-act="${a[0]}">${t(a[1])}</button>`:''}</div>`}
  return`<div class="mini"><button class="mo" data-act="spfull" aria-label="${esc(t('Now playing')+': '+now.n+', '+now.a)}">${pic_(cover())}<span class="two"><b class="cut">${esc(now.n)}</b><span class="mute small cut">${esc(now.a)}</span></span></button>${btn('sptoggle','x',t(now.play?'Pause':'Play')).replace(/<svg.*<\/svg>/,sg(now.play?'pause':'play'))}${btn('spnext','x',t('Next')).replace(/<svg.*<\/svg>/,sg('next'))}<i class="ml"><i data-spb></i></i></div>`}
 const big=()=>{const b=(a,s,n,c='')=>`<button class="ic ${c}" data-act="${a}" aria-label="${t(n)}">${s}</button>`;return`<div class="now"><div class="sph">${btn('spfull','down',t('Back'))}<span class="small grow cut">${esc(now.al||t('Now playing'))}</span>${btn('spopen','dots',t('Open in Spotify'))}</div><div class="art">${pic_(cover())}</div><div class="nt"><b class="cut">${esc(now.n)}</b><span class="mute cut">${esc(now.a)}</span></div><div class="sk"><input type="range" data-spk min="0" max="${now.dur||1}" step="1000" value="${pos()}" ${now.dur?'':'disabled'} aria-label="${t('Position in the song')}"><div class="small mute"><span data-spt>${mmss(pos())}</span><span>${mmss(now.dur)}</span></div></div><div class="ctl">${b('spshuf',ic('shuf'),'Shuffle',now.sh?'act':'')}${b('spprev',sg('prev'),'Previous')}${b('sptoggle',sg(now.play?'pause':'play'),now.play?'Pause':'Play','go')}${b('spnext',sg('next'),'Next')}${b('sprep',ic('rep'),now.rep==1?'Repeat this song':'Repeat',now.rep?'act':'').replace('</button>',now.rep==1?'<b class="one">1</b></button>':'</button>')}</div>${isDemo()?`<p class="small mute">${note()}</p>`:''}</div>`};
 function draw(){const e=$('sp');if(isDemo()&&!now)dset(0,false);const on=shown();e.hidden=!on;$('os').dataset.sp=on&&wide()?S.spside:'';root.classList.toggle('spr',on&&wide()&&S.spside=='right');root.classList.toggle('spl',on&&wide()&&S.spside=='left');e.setAttribute('aria-label','Spotify');
  const b=$('bar').querySelector('.mus');if(b)b.setAttribute('aria-pressed',on);if(!on)return;if(full&&!now)full=false;
  const nav=[['home','home','Home'],['search','search','Search'],['lib','book','Library']];
  keep(e.firstElementChild,full?big():`<div class="spv" data-scroll>${P[tab]()}</div>${isDemo()?`<p class="small mute sn">${note()}</p>`:''}${mini()}<nav class="spn">${nav.map(([k,i,n])=>`<button data-act="sptab" data-v="${k}" ${tab==k?'aria-current="page"':''}>${ic(i)}<span>${t(n)}</span></button>`).join('')}</nav>`);tick();Glass.soon(true)}
 let hold=false;function tick(){if(!now||$('sp').hidden)return;const p=pos(),e=$('sp');if(isDemo()&&now.play&&now.dur&&p>=now.dur)return now.rep==1?cmd('seek',0):cmd('next');const b=e.querySelector('[data-spb]'),r=e.querySelector('[data-spk]'),x=e.querySelector('[data-spt]'),f=now.dur?p/now.dur*100:0;if(b)b.style.width=f+'%';if(r&&!hold){r.value=p;r.style.setProperty('--f',f+'%');if(x)x.textContent=mmss(p)}}
 setInterval(()=>{if(!document.hidden)tick()},500);
 document.addEventListener('input',e=>{const d=e.target.dataset;if(d?.spk!=null){hold=true;const v=+e.target.value;e.target.style.setProperty('--f',v/(now?.dur||1)*100+'%');$('sp').querySelector('[data-spt]').textContent=mmss(v)}else if(d?.spq!=null)q=e.target.value});
 document.addEventListener('change',e=>{if(e.target.dataset?.spk!=null){hold=false;cmd('seek',+e.target.value)}});
 window.addEventListener('resize',()=>draw());
 function toggle(){if(!wide()){over=!over;closePanels();return draw()}S.sp=!S.sp;save();sync();refresh()}
 const search=x=>go('spotify:search:'+encodeURIComponent(x));
 const acts={spot:toggle,sptab(e){tab=e.dataset.v;draw();$('sp').querySelector('.spv').scrollTop=0},spfull(){full=!full;draw();anim($('sp').firstElementChild,[{opacity:.3,transform:'translateY(24px)'},{opacity:1,transform:'none'}],200)},sptoggle:()=>cmd('toggle'),spnext:()=>cmd('next'),spprev:()=>cmd('prev'),spshuf:()=>cmd('shuffle',!now?.sh),sprep:()=>cmd('repeat',{0:2,2:1,1:0}[now?.rep||0]),
  spgo:e=>go(e.dataset.v),spopen:()=>isDemo()?go('spotify:'):search(now.n+' '+now.a),spstart:()=>go('spotify:'),spfind(e){const r=S.spr[+e.dataset.v];if(r)search(r.n+' '+r.a)},spdemo(e){dset(+e.dataset.v,true);draw()},spsearch(){const i=$('sp').querySelector('[data-spq]');if(i?.value.trim())search(i.value.trim());else i?.focus()},spmood:e=>search(t(e.dataset.v)),spadd:()=>edit(),spedit:e=>edit(find('sps',e.closest('[data-id]').dataset.id)),spretry(){tries=0;st='off';sync();draw()}};
 return{draw,sync,acts,link,script:()=>PSH_BASE+PS,line,get state(){return st},get now(){return now}}
})();
