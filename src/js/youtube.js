/* The YouTube side of the music panel: YouTube's own small player in plain sight, with this page's buttons under it.
   YouTube allows no hidden player, no sound without the picture and nothing over the picture, so the player stops
   when its panel goes away. It needs the shell of the Windows program (program/app/main.js); a browser shows a sample.
   The list is the user's own: links that were pasted in. There is no search and no account. */
const Yt=(()=>{
 const HOSTS=/^(?:www\.|m\.|music\.)?(?:youtube\.com|youtube-nocookie\.com)$/,VID=/^[\w-]{11}$/,LST=/^(?:PL|UU|FL|OL|LL)[\w-]{8,60}$/;
 const isDemo=()=>!WinApp.on,shell=()=>isDemo()||!!WinApp.desk?.yt,el=()=>$('ytv');
 /* p = the video in the player: x its row, st load | play | pause | end | err, t and d in seconds */
 let p=null,frame=null,live=false,q='',past=[],later=0,watch=0,asking=0,tries=0,misses=0,box=null,drag=false,vt=0,was=70;
 const list=()=>isDemo()?box||=sample():S.yt,keepList=()=>{if(!isDemo())save()},row=id=>list().find(x=>x.id==id),isOn=()=>p?.st=='play'||p?.st=='load',pos=()=>!p?0:clamp(p.t+(p.st=='play'?(Date.now()-p.at)/1000:0),0,p.d||1e9),mmss=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),z=n=>String(n).padStart(2,'0');return h?h+':'+z(Math.floor(s/60)%60)+':'+z(s%60):Math.floor(s/60)+':'+z(s%60)};
 function sample(){const h=S.lang=='hu';return[[h?'Esti séta a parton':'Evening walk on the shore','Minta Csatorna',214],[h?'Dzsessz tanuláshoz':'Jazz for studying','Kék Óra',3605],[h?'Nyári válogatás':'Summer mix','Városi Zaj',0],[h?'Eső az ablakon':'Rain on the window','Napsugár',1820]].map(([n,a,d],i)=>({id:'yd'+i,k:d?'v':'l',y:'',n,a,d}))}

 /* ---- links ---- */
 function link(s){let u;try{u=new URL(/^[a-z]+:\/\//i.test(s)?s:'https://'+s)}catch(e){return null}
  const h=u.hostname.toLowerCase(),b=u.pathname.split('/').filter(Boolean),l=u.searchParams.get('list')||'';let v='';
  if(h=='youtu.be')v=b[0]||'';else if(!HOSTS.test(h))return null;else if(b[0]=='watch')v=u.searchParams.get('v')||'';else if(/^(shorts|embed|live|v)$/.test(b[0]))v=b[1]||'';
  return VID.test(v)?{k:'v',y:v}:LST.test(l)?{k:'l',y:l}:null}
 const links=s=>s.split(/[\s,<>"]+/).filter(Boolean).slice(0,100).map(link).filter(Boolean),url=x=>x.k=='l'?'https://www.youtube.com/playlist?list='+x.y:'https://www.youtube.com/watch?v='+x.y;
 function add(){const s=q.trim(),l=links(s);if(!s)return $('sp').querySelector('[data-ytq]')?.focus();if(!l.length)return say(t('That is not a YouTube link.'));let first=null,n=0;
  for(const x of l){const old=list().find(y=>y.k==x.k&&y.y==x.y);if(old){first||=old;continue}if(list().length>=300){say(t('The list is full.'));break}const y={id:uid(),...x,n:'',a:''};list().push(y);first||=y;n++;name(y)}
  q='';keepList();if(first&&!isOn())play(first);else{draw();say(n?t(n>1?'{n} added to the list':'Added to the list',{n}):t('It is already in the list'))}}
 async function name(x){if(isDemo()||!shell())return;try{const r=await WinApp.desk.yt('info',x.k,x.y);if(r?.n&&!x.n){x.n=String(r.n).slice(0,200);x.a=String(r.a||'').slice(0,100);keepList();calm(draw)}}catch(e){}}
 const label=x=>x.n||t(x.k=='l'?'Playlist':'YouTube video')+(x.y?' · '+x.y.slice(0,11):'');

 /* ---- the player. It speaks the messages of YouTube's own player interface; where those do not get through, the shell asks the player ---- */
 const ORG='https://www.youtube-nocookie.com',post=o=>{try{frame?.contentWindow?.postMessage(JSON.stringify({...o,id:'dm',channel:'widget'}),ORG)}catch(e){}};
 function tell(func,...args){if(isDemo()||!frame)return;if(live)post({event:'command',func,args});else WinApp.desk.yt('do',func,args).catch(()=>{})}
 function end(){clearTimeout(later);clearTimeout(watch);clearInterval(asking);frame?.remove();frame=null;live=false}
 function play(x,back){if(!x||!shell())return;clearTimeout(later);if(p&&!back&&p.x!=x)past=[...past.slice(-49),p.x.id];Music.quiet();if(!x.n)name(x);const same=frame&&live&&p?.x.k=='v'&&x.k=='v'&&p.st!='err';
  p={x,st:'load',t:0,d:x.d||0,at:Date.now(),n:x.n,a:x.a,v:x.k=='v'?x.y:'',i:0,c:0,old:same,err:''};
  if(isDemo()){p.st='play';if(!p.d)p.d=240;return draw()}
  if(same){tell('loadVideoById',x.y);guard()}else make(x);draw()}
 function make(x){end();tries=0;const f=frame=document.createElement('iframe'),o=new URLSearchParams({autoplay:1,enablejsapi:1,playsinline:1,rel:0,fs:0,hl:S.lang});if(x.k=='l')o.set('list',x.y);
  f.title='YouTube';f.allow='autoplay; encrypted-media';f.src=`${ORG}/embed/${x.k=='l'?'videoseries':x.y}?${o}`;f.onload=()=>{if(frame==f&&!live)post({event:'listening'})};el().replaceChildren(f);
  asking=setInterval(()=>{if(frame!=f)return;if(!live)post({event:'listening'});if(!live&&++tries>8)WinApp.desk.yt('look').then(r=>{if(r&&frame==f&&!live)take(r)},()=>{});if(live||tries>1e5)clearInterval(asking)},500);guard()}
 /* nothing came back: no internet, or YouTube is not reachable */
 function guard(){clearTimeout(watch);const c=p;watch=setTimeout(()=>{if(p==c&&p.st=='load'&&!p.d)fail(0)},20000)}
 window.addEventListener('message',e=>{if(!frame||e.source!=frame.contentWindow||e.origin!=ORG)return;let m;try{m=typeof e.data=='string'?JSON.parse(e.data):e.data}catch(x){return}if(!m||typeof m!='object')return;
  if(!live){live=true;clearInterval(asking);for(const n of['onStateChange','onError'])post({event:'command',func:'addEventListener',args:[n]})}
  if(m.event=='onReady'||m.event=='initialDelivery')ready();if(m.event=='onStateChange')take({playerState:typeof m.info=='object'?m.info?.playerState:m.info});else if(m.event=='onError')fail(+(m.info?.errorCode??m.info)||0);else if(m.info&&typeof m.info=='object')take(m.info)});
 function ready(){vt=Date.now();tell('setVolume',S.ytvol);if(S.ytvol)tell('unMute');else tell('mute')}
 function take(i){if(!p)return;const num=v=>typeof v=='number'&&isFinite(v),was_=p.st+p.n+p.d+p.i+p.c,v=i.videoData;
  /* the video before this one may still send a few last words */
  if(p.old){if(v?.video_id?v.video_id==p.x.y:[-1,3].includes(i.playerState))p.old=false;else return}
  if(i.errorCode||i.error)return fail(+i.errorCode||0);
  if(!live&&!p.said&&num(i.playerState)){p.said=true;ready()}
  if(v&&v.video_id){p.v=v.video_id;if(v.title){p.n=v.title;p.a=v.author||'';const x=p.x;if(x.k=='v'&&x.y==v.video_id&&(x.n!=v.title||x.a!=p.a)){x.n=v.title.slice(0,200);x.a=p.a.slice(0,100);keepList()}}}
  if(Array.isArray(i.playlist))p.c=i.playlist.length;if(num(i.playlistIndex)&&i.playlistIndex>=0)p.i=i.playlistIndex;
  if(num(i.duration)&&i.duration>0)p.d=i.duration;if(num(i.currentTime)){p.t=i.currentTime;p.at=Date.now()}
  /* the volume of YouTube's own slider counts too; while ours has just moved, its old value is not taken back */
  if(num(i.volume)&&Date.now()-vt>1500&&p.st!='load'){const n=i.muted?0:Math.round(i.volume);if(n!=S.ytvol){S.ytvol=n;if(n)was=n;save();loud_()}}
  /* right after a restart the old end may still be reported */
  if(num(i.playerState)&&!(i.playerState==0&&Date.now()-(p.from||0)<1500)){const o=p.st,s={1:'play',2:'pause',3:o=='play'?'play':'load',0:'end',5:'pause'}[i.playerState]||o;
   if(s!='play'&&o=='play'){p.t=num(i.currentTime)?i.currentTime:pos();p.at=Date.now()}else if(s=='play'&&o!='play'&&!num(i.currentTime))p.at=Date.now();p.st=s;
   if(s=='play'){misses=0;clearTimeout(watch);clearTimeout(later);if(o!='play'){if(!visible())return pause();Music.quiet()}}
   /* a playlist goes on by itself; its last video ends for good */
   if(s=='end'&&o!='end'){clearTimeout(later);const c=p;later=setTimeout(()=>{if(p==c&&p.st=='end')over()},p.x.k=='l'?2500:50)}}
  if(was_!=p.st+p.n+p.d+p.i+p.c)calm(draw)}
 function fail(c){if(!p||p.st=='err')return;clearTimeout(watch);p.st='err';p.err=c==100?'This video is not there any more.':c==101||c==150?'The owner does not allow this video outside YouTube.':c==2||c==5?'YouTube can’t play this video.':c==153?'YouTube refused the player (153).':'YouTube did not answer. Check the internet.';calm(draw);
  /* the rest of the list goes on, but a dead connection must not run through all of it */
  if(c&&c!=153&&++misses<4&&list().length>1){const o=p;later=setTimeout(()=>{if(p==o&&p.st=='err')step(1,true)},6000)}}

 /* ---- the order of the list ---- */
 function after(auto){const l=list(),i=l.indexOf(p?.x);if(!l.length)return null;if(S.ytsh&&l.length>1){const o=l.filter(x=>x!=p?.x),n=o.filter(x=>!past.includes(x.id));if(!n.length&&auto&&!S.ytrep)return null;const r=n.length?n:o;if(!n.length)past=[];return r[Math.floor(Math.random()*r.length)]}
  return l[i+1]||(auto&&S.ytrep!=2?null:l[0])}
 function over(){if(Music.napEnd())return draw();if(S.ytrep==1&&p.x.k=='v')return again();const x=after(true);if(x==p.x)return again();x?play(x):draw()}
 function again(){p.t=0;p.at=p.from=Date.now();if(p.x.k=='l')return isDemo()?(p.st='play',draw()):make(p.x);p.st='play';tell('seekTo',0,true);tell('playVideo');draw()}
 function step(d,auto){if(!p)return;if(p.x.k=='l'&&p.st!='err'&&p.c>1&&(d>0?p.i<p.c-1:p.i>0&&pos()<=3))return tell(d>0?'nextVideo':'previousVideo');
  if(d>0){const x=after(auto);if(x&&x!=p.x)play(x);else if(x&&!auto)again();return}
  if(pos()>3||p.st=='end')return seek(0);let x=null;while(past.length&&!x)x=row(past.pop());const l=list();x||=l[l.indexOf(p.x)-1];x?play(x,true):seek(0)}
 function seek(s){if(!p||p.st=='err')return;s=clamp(s,0,p.d||0);p.t=s;p.at=Date.now();if(p.st=='end'){p.st='play';p.from=Date.now();clearTimeout(later)}tell('seekTo',s,true);draw()}
 function pause(){if(!p||p.st!='play'&&p.st!='load')return;p.t=pos();p.at=Date.now();p.st='pause';tell('pauseVideo');calm(draw)}
 function toggle(){if(!p||p.st=='err'&&!p.x)return play(list()[0]);if(p.st=='err')return play(p.x,true);if(isOn())return pause();if(!frame&&!isDemo())return play(p.x,true);if(p.st=='end')return again();Music.quiet();p.st='play';p.at=Date.now();tell('playVideo');draw()}
 function volume(v,now){S.ytvol=clamp(Math.round(v),0,100);if(S.ytvol)was=S.ytvol;vt=Date.now();if(S.ytvol)tell('unMute');else tell('mute');tell('setVolume',S.ytvol);if(!now){save();draw()}}
 function drop_(x){const l=list(),i=l.indexOf(x);if(i<0)return;l.splice(i,1);const on=p?.x==x;if(on){end();p=null}past=past.filter(k=>k!=x.id);keepList();draw();say(t('Removed from the list'),()=>{list().splice(Math.min(i,list().length),0,x);keepList();draw()})}
 function clear(){const l=[...list()];ask({title:t('Clear the list?'),note:t('{n} links are removed.',{n:l.length}),ok:t('Clear'),save:()=>{list().length=0;past=[];end();p=null;keepList();draw();return null}})}
 function move(x,d){const l=list(),i=l.indexOf(x),j=i+d;if(i<0||j<0||j>=l.length)return;l.splice(i,1);l.splice(j,0,x);keepList();draw()}

 /* ---- the panel ---- */
 const visible=()=>S.mus=='yt'&&Music.shown()&&!S.locked;
 const menuOf=e=>{const x=row(e.dataset.v),l=list(),i=l.indexOf(x);if(!x)return null;return[{n:t('Play'),i:'play',f:()=>play(x)},{n:t('Move up'),i:'up',dis:i<1,f:()=>move(x,-1)},{n:t('Move down'),i:'down',dis:i>l.length-2,f:()=>move(x,1)},x.y&&'-',x.y&&{n:t('Open on YouTube'),i:'globe',f:()=>out(x)},x.y&&{n:t('Copy the link'),i:'copy',f:()=>copy(url(x))},'-',{n:t('Remove from the list'),i:'x',f:()=>drop_(x)}]};
 const out=x=>{pause();Launcher.web(x.k=='v'?url(x)+(p?.x==x&&pos()>5?'&t='+Math.floor(pos())+'s':''):url(x))};
 const note=()=>!shell()?t('The player needs the new installer of the program once. Your settings and your list stay.'):isDemo()?t('Sample without picture and sound. In the Windows app YouTube’s own player is here.'):list().length?t('Choose a video from the list.'):t('Paste a YouTube link below, and it starts here.');
 const total=()=>p?.d?S.sprem?'-'+mmss(p.d-pos()):mmss(p.d):'0:00';
 function ctl(){const{cb,sg}=Music.ui,on=p&&p.st!='err',off=on?'':'disabled',f=p?.d?pos()/p.d*100:0,go=isOn(),n=list().length;
  return`${p?`<div class="yn"><div class="two"><b class="cut" title="${esc(p.n||label(p.x))}">${esc(p.n||label(p.x))}</b><span class="mute small${p.st=='err'?'':' cut'}">${p.st=='err'?esc(t(p.err)):esc([p.c>1?p.i+1+' / '+p.c:'',p.st=='load'&&!p.d?t('Loading…'):p.a].filter(Boolean).join(' · '))||'&nbsp;'}</span></div>${p.x.y?cb('ytout',ic('globe'),'Open on YouTube'):''}</div>`:''}
<div class="sk"><input type="range" data-ytk min="0" max="${p?.d||1}" step="1" value="${pos()}" style="--f:${f}%" ${on&&p.d?'':'disabled'} aria-label="${t('Position in the video')}" aria-valuetext="${mmss(pos())}"><div class="small mute"><span data-ytt>${mmss(pos())}</span><button class="small mute" data-act="sprem" data-ytr aria-label="${t('Show the time left')}" aria-pressed="${S.sprem}">${total()}</button></div></div>
<div class="ctl">${cb('ytsh',ic('shuf'),'Shuffle',S.ytsh?'act':'',S.ytsh)}${cb('ytprev',sg('prev'),'Previous')}${cb('yttoggle',sg(go?'pause':'play'),go?'Pause':'Play','go')}${cb('ytnext',sg('next'),'Next')}${cb('ytrep',ic('rep')+(S.ytrep==1?'<b class="one">1</b>':''),S.ytrep==1?'Repeat this video':'Repeat',S.ytrep?'act':'',S.ytrep)}</div>
<div class="tl"><button data-act="ytjump" data-v="-10" ${off} aria-label="${t('Back 10 seconds')}">${ic('undo')}10</button><button data-act="ytjump" data-v="10" ${off} aria-label="${t('Forward 10 seconds')}">10${ic('undo')}</button><button class="grow${Music.napOn?' act':''}" data-act="ytnap" aria-label="${t('Sleep timer')}" title="${t('Sleep timer')}">${ic('moon')}<span class="cut" data-ytz>${Music.napText()}</span></button></div>
<div class="vo">${cb('ytmute',ic(S.ytvol?'vol':'mute'),S.ytvol?'Mute':'Sound on')}<span class="sk grow"><input type="range" data-ytvol min="0" max="100" step="1" value="${S.ytvol}" style="--f:${S.ytvol}%" aria-label="${t('Volume')}"></span><span class="small mute" data-ytvt>${S.ytvol}%</span></div>`}
 function rows(){const l=list(),eq=`<i class="eq${p?.st=='play'?'':' still'}" aria-hidden="true"><i></i><i></i><i></i></i>`;
  return`<div class="yq" data-enter="ytadd"><input data-ytq value="${esc(q)}" placeholder="${t('Paste a YouTube link')}" aria-label="${t('Paste a YouTube link')}" autocomplete="off" spellcheck="false" ${isDemo()||!shell()?'disabled':''}><button class="p ic" data-act="ytadd" aria-label="${t('Add')}" title="${t('Add')}" ${isDemo()||!shell()?'disabled':''}>${ic('plus')}</button></div>
<div class="yh"><h2>${t('My list')}</h2>${l.length?`<span class="mute small">${l.length}</span>`:''}</div><div class="yl" data-scroll>${l.map(x=>{const on=p?.x==x;return`<div class="srw yr" data-v="${x.id}"><button class="sr${on?' on':''}" data-act="ytplay" data-v="${x.id}" ${on?'aria-current="true"':''}><span class="two"><b class="cut">${on?eq:''}${esc(label(x))}</b><span class="mute small cut">${x.k=='l'?t('Playlist')+(x.a?' · ':''):''}${esc(x.a)||(x.k=='l'?'':'YouTube')}</span></span>${x.d?`<span class="mute small">${mmss(x.d)}</span>`:''}</button><button class="ic" data-act="ytmore" data-v="${x.id}" aria-label="${esc(t('Options')+': '+label(x))}">${ic('dots')}</button></div>`}).join('')||`<p class="mute small">${t('Copy a link on YouTube, and paste it above. A whole playlist works too.')}</p>`}</div>`}
 function draw(){const b=$('sp').children[1];if(!visible())return pause();const v=el(),h=!!p&&isDemo();
  if(!frame){const s=`<span class="yp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z"/></svg></span><span class="small">${esc(note())}</span>`;if(v.dataset.s!=s||!v.firstChild){v.dataset.s=s;v.innerHTML=s}}else delete v.dataset.s;
  v.classList.toggle('on',!!frame);v.classList.toggle('go',h&&p.st=='play');keep(b.querySelector('.yhd'),Music.tabs());keep(b.querySelector('.yct'),shell()?ctl():'');keep(b.querySelector('.yls'),shell()?rows():'')}
 function loud_(){const e=$('sp').querySelector('[data-ytvol]');if(!e)return;e.value=S.ytvol;e.style.setProperty('--f',S.ytvol+'%');$('sp').querySelector('[data-ytvt]').textContent=S.ytvol+'%'}
 function tick(){if(!p||!visible())return;const s=pos(),e=$('sp');if(isDemo()&&p.st=='play'&&s>=p.d){p.st='end';return over()}const r=e.querySelector('[data-ytk]');if(r&&!drag&&p.d){r.value=s;r.style.setProperty('--f',s/p.d*100+'%');e.querySelector('[data-ytt]').textContent=mmss(s)}if(!drag&&S.sprem){const z=e.querySelector('[data-ytr]');if(z)z.textContent=total()}const z=e.querySelector('[data-ytz]');if(z)z.textContent=Music.napText()}
 setInterval(tick,500);
 document.addEventListener('input',e=>{const d=e.target.dataset,v=e.target.value;if(d?.ytk!=null){drag=true;e.target.style.setProperty('--f',v/(p?.d||1)*100+'%');$('sp').querySelector('[data-ytt]').textContent=mmss(+v)}else if(d?.ytvol!=null){volume(+v,true);loud_()}else if(d?.ytq!=null){q=v;if(e.inputType=='insertFromPaste'&&links(q).length)setTimeout(add)}});
 document.addEventListener('change',e=>{const d=e.target.dataset;if(d?.ytk!=null){drag=false;seek(+e.target.value)}else if(d?.ytvol!=null)volume(+e.target.value)});
 const under=(e,m,w)=>{const r=e.getBoundingClientRect();if(m)menu(r.right-w,r.bottom+4,m)};
 const acts={ytadd:add,ytplay(e){const x=row(e.dataset.v);x==p?.x&&p.st!='err'&&p.st!='end'?toggle():play(x)},ytmore:e=>under(e,menuOf(e),240),yttoggle:toggle,ytnext:()=>p?step(1):play(after()),ytprev:()=>step(-1),ytsh(){past=[];set('ytsh',!S.ytsh)},ytrep:()=>set('ytrep',{0:2,2:1,1:0}[S.ytrep]),ytjump:e=>seek(pos()+ +e.dataset.v),ytmute:()=>volume(S.ytvol?0:was||70),ytout:()=>p&&out(p.x),ytnap:e=>{const r=e.getBoundingClientRect();Music.napMenu(r.left,r.top-300,true)}};
 const panelItems=()=>[{n:t('Clear the list'),i:'trash',dis:!list().length||isDemo(),f:clear}];
 return{draw,acts,pause,menuOf,panelItems,link,take,get now(){return p},get live(){return live}}
})();
