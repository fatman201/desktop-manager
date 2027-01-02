'use strict';
/* =====================================================================
   TIME: timers, a stopwatch and alarms, in one window.

   S.tmr  timers {id,n,ms,end,left}: end = when it rings (0: paused, with left still to go)
   S.alm  alarms {id,t:'07:30',n,d:[0…6, Monday first],on,at,z}: at = the next time, z = snoozed until
   S.sw   stopwatch {at,acc,laps}

   Times are kept as moments, so nothing is lost when the page is opened
   again. What should have rung while it was closed, or while the computer
   slept, is told as missed and does not ring late. The sounds are made here
   (Web Audio), there are no sound files.
   ===================================================================== */
Object.assign(I,{timer:'M5.500 13.500a6.500 6.500 0 1 0 13 0 6.500 6.500 0 1 0-13 0M12 13.500V10M10 3.500h4M12 3.500V7M17.500 6.500l1.500 1.500',pause:'M9 6v12M15 6v12',go:'M8 5.500v13l10.500-6.500z',flag:'M6 20V5h11l-2.500 3.700L17 12.500H6'});
const Tmr=(()=>{
 const win_=()=>S.wins.find(w=>w.app=='time'),two=n=>String(n).padStart(2,'0'),MAX=8,find_=(k,id)=>S[k].find(x=>x.id==id);
 const fmt=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return(h?h+':'+two(m):m)+':'+two(s%60)};
 /* '1 hour 5 min' */
 const dur=(ms,sec=true)=>{const s=Math.round(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60,r=s%60;return[h&&t(h==1?'1 hour':'{n} hours',{n:h}),m&&t('{n} min',{n:m}),sec&&r&&t('{n} s',{n:r})].filter(Boolean).join(' ')||t(sec?'{n} s':'less than a minute',{n:0})};
 const left=x=>x.end?Math.max(0,x.end-Date.now()):x.left,name=x=>x.n||dur(x.ms),hm=v=>clock(new Date('2024-01-01T'+v)),at_=v=>clock(new Date(v));
 /* after a change: saved, and shown everywhere */
 const done=()=>{save();calm(()=>{drawBar();Widgets.redo('tim');const w=win_();if(w)drawBody(w)})};

 /* ================= timers ================= */
 function add(ms,n=''){if(!(ms>=1000))return say(t('Set a time first.'));if(S.tmr.length>=MAX)return say(t('{n} timers can run at once. Delete one first.',{n:MAX}));unlock_();S.tmr.push({id:uid(),n:String(n).slice(0,60),ms:Math.min(ms,359999e3),end:Date.now()+Math.min(ms,359999e3),left:0});done();return true}
 function hold(x){if(!x)return;if(x.end){x.left=Math.max(1,left(x));x.end=0}else{x.end=Date.now()+x.left;x.left=0}done()}
 function more(x,ms){if(!x)return;if(x.end)x.end+=ms;else x.left+=ms;x.ms=Math.max(x.ms,left(x));done()}
 function drop_(k,x,n){if(!x)return;const i=S[k].indexOf(x);S[k]=S[k].filter(y=>y!=x);done();say(t('“{n}” was deleted',{n}),()=>{S[k].splice(i,0,x);if(k=='alm'&&x.on)x.at=next(x);done()})}

 /* ================= alarms ================= */
 const DAY=i=>new Date(2024,0,1+i).toLocaleDateString(locale(),{weekday:'short'}).replace('.','');
 const next=(x,from=Date.now())=>{const[h,m]=x.t.split(':').map(Number),d=new Date(from);for(let i=0;i<9;i++){const q=new Date(d.getFullYear(),d.getMonth(),d.getDate()+i,h,m);if(+q>from&&(!x.d.length||x.d.includes((q.getDay()+6)%7)))return+q}return 0};
 const days=x=>{const k=x.d.join('');return k==''?t('Once'):k=='0123456'?t('Every day'):k=='01234'?t('On weekdays'):k=='56'?t('At weekends'):x.d.map(DAY).join(', ')};
 const until=v=>t('Rings in {n}',{n:dur(Math.max(0,Math.ceil((v-Date.now())/6e4)*6e4),false)});
 function edit(x){if(!x&&S.alm.length>=30)return say(t('Delete an alarm first.'));ask({title:t(x?'Edit alarm':'New alarm'),fields:[{k:'t',type:'time',label:t('Time'),v:x?.t||'07:00',attr:'required'},{k:'n',label:t('Name'),v:x?.n||'',ph:t('Alarm')},{k:'d',type:'checks',label:t('Repeat on these days (none: only once)'),v:(x?.d||[]).map(String),opts:[0,1,2,3,4,5,6].map(i=>[String(i),DAY(i),''])}],
  save(v){if(!/^\d\d:\d\d/.test(v.t))return t('Set a time first.');const o=x||{id:uid()};Object.assign(o,{t:v.t.slice(0,5),n:v.n.slice(0,60),d:v.d.map(Number).sort(),on:true,z:0});o.at=next(o);if(!x)S.alm.push(o);unlock_();form.after=()=>{done();say(until(o.at))}},del:x&&(()=>drop_('alm',x,hm(x.t)))})}
 function flip(x,on){if(!x)return;x.on=on;x.z=0;if(on){x.at=next(x);unlock_()}done();if(on)say(until(x.at))}
 const soonest=()=>S.alm.map(x=>({x,at:x.z||(x.on?x.at:0)})).filter(o=>o.at).sort((a,b)=>a.at-b.at)[0];

 /* ================= the sound ================= */
 let ac=null,src=null,vol=null;
 /* a browser allows sound only after a click, so the click that sets a timer or an alarm prepares it */
 const unlock_=()=>{try{ac||=new AudioContext();if(ac.state=='suspended'&&!src)ac.resume().then(()=>{if(!src)ac.suspend()},()=>{})}catch(e){}};
 function wave(k){const r=ac.sampleRate,b=ac.createBuffer(1,Math.round(r*2.4),r),d=b.getChannelData(0);
  /* start, frequency, length, strength, how slowly it begins, [overtone, strength]… */
  const n=(at,f,len,a,att,o)=>{const i0=Math.round(at*r),N=Math.min(d.length-i0,Math.round(len*r));for(let i=0;i<N;i++){const s=i/r,e=Math.min(1,s/att)*Math.exp(-s*5/len)*Math.min(1,(N-i)/(r*.01));let v=0;for(const[m,w]of o)v+=w*Math.sin(2*Math.PI*f*m*s)*Math.exp(-s*m);d[i0+i]+=a*e*v}};
  if(k=='soft')[[0,523.25],[.28,659.26],[.56,783.99],[.98,1046.5]].forEach(([s,f])=>n(s,f,1.4,.42,.03,[[1,1],[2,.18]]));
  else if(k=='beep')for(let i=0;i<4;i++)n(i*.17,1318.5,.15,.5,.004,[[1,1],[3,.25]]);
  else[[0,880],[.34,1108.73],[.68,1318.51]].forEach(([s,f])=>n(s,f,1.7,.36,.004,[[1,1],[2.76,.45],[5.4,.2]]));
  let max=0;for(const v of d)max=Math.max(max,Math.abs(v));if(max>.95)for(let i=0;i<d.length;i++)d[i]*=.95/max;return b}
 const loud=()=>(S.tmvol/100)**1.6;
 function play(loop){hush();try{ac||=new AudioContext();src=ac.createBufferSource();src.buffer=wave(S.tmsnd);src.loop=loop;vol=ac.createGain();vol.gain.setValueAtTime(loop?loud()*.25:loud(),ac.currentTime);if(loop)vol.gain.linearRampToValueAtTime(loud(),ac.currentTime+8);src.connect(vol).connect(ac.destination);const me=src;src.onended=()=>{if(src==me)hush()};src.start();ac.resume().catch(()=>{})}catch(e){src=null}}
 function hush(){const s=src;src=null;if(s){s.onended=null;try{s.stop()}catch(e){}ac?.suspend().catch(()=>{})}}

 /* ================= ringing ================= */
 /* the card is a second dialog, so it lies over the lock screen, and over an open question too */
 let Q=[];const box=()=>$('ring');
 function ring(o){Q.push({...o,since:Date.now()});play(true);WinApp.ping(S.locked?t(o.k=='t'?'Timer':'Alarm'):`${t(o.k=='t'?'Time is up':'Alarm')}: ${o.n}`,true);show()}
 const miss=(k,n,at)=>{notify(k,{n,w:at_(at)},'win:time',[],{title:t('Missed'),stay:true,kind:'miss'+at})};
 function show(){const d=box();if(!Q.length){hush();if(d.open)d.close();return}
  d.innerHTML=Q.map((o,i)=>`<section>${orb(o.k=='t'?'timer':'bell')}<h2 class="cut">${esc(o.k=='t'?t('Time is up'):o.n)}</h2><b class="rt">${esc(o.k=='t'?o.n:clock())}</b><div class="row"><button data-act="${o.k=='t'?'tmagain':'tmsnooze'}" data-n="${i}">${ic(o.k=='t'?'plus':'moon')}<span>${o.k=='t'?t('1 more minute'):t('Snooze, {n} min',{n:S.tmsnz})}</span></button><button class="p" data-act="tmstop" data-n="${i}">${ic('check')}<span>${t('Stop')}</span></button></div></section>`).join('');
  d.setAttribute('aria-label',t(Q[0].k=='t'?'Time is up':'Alarm'));front()}
 /* an open question makes everything outside it unreachable, unless the card opens in the same way */
 function front(){const d=box(),want=$('dlg').open;if(d.open&&d.matches(':modal')==want)return;const was=document.activeElement;if(d.open)d.close();if(want)d.showModal();else{d.show();if(was&&was!=document.body)was.focus({preventScroll:true});else document.activeElement?.blur()}Glass.soon()}
 const off=i=>{Q.splice(i,1);show()};
 box().addEventListener('cancel',e=>{e.preventDefault();Q=[];show()});

 let sec=0;
 function tick(){const now=Date.now();let hit=false;if(SCR){if(now-sec>450){sec=now;live()}return}   /* only the main window rings */
  for(const x of[...S.tmr])if(x.end&&x.end<=now){S.tmr=S.tmr.filter(y=>y!=x);hit=true;now-x.end<6e4?ring({k:'t',n:name(x),nm:x.n}):miss('The timer “{n}” ended at {w}.',name(x),x.end)}
  for(const x of S.alm){const z=x.z&&x.z<=now,a=x.on&&x.at&&x.at<=now;if(!z&&!a)continue;hit=true;const at=a?x.at:x.z;if(z)x.z=0;if(a){if(x.d.length)x.at=next(x,now);else{x.on=false;x.at=0}}now-at<3e5?ring({k:'a',id:x.id,n:x.n||t('Alarm')}):miss('The alarm “{n}” should have rung at {w}.',x.n||t('Alarm'),at)}
  /* nobody is there: it stops by itself and stays in the list of notifications */
  const old=Q.filter(o=>now-o.since>(o.k=='t'?12e4:3e5));if(old.length){Q=Q.filter(o=>!old.includes(o));old.forEach(o=>miss(o.k=='t'?'The timer “{n}” ended at {w}.':'The alarm “{n}” rang at {w}.',o.n,o.since));show()}
  if(Q.length){front();if(!src)play(true)}
  if(hit)done();if(now-sec>450){sec=now;live()}}
 setInterval(tick,500);try{const w=new Worker('js/tick.js');w.onmessage=tick;w.onerror=e=>e.preventDefault()}catch(e){}
 /* the numbers that run, wherever they are shown */
 function live(){if(document.hidden)return;for(const e of document.querySelectorAll('[data-tml]')){const x=find_('tmr',e.dataset.tml);if(x&&e.textContent!=fmt(left(x)))e.textContent=fmt(left(x))}
  for(const e of document.querySelectorAll('[data-tmr]')){const x=find_('tmr',e.dataset.tmr);if(x)e.style.strokeDashoffset=100-left(x)/x.ms*100}
  for(const e of document.querySelectorAll('[data-tma]')){const v=until(+e.dataset.tma);if(+e.dataset.tma>Date.now()&&e.textContent!=v)e.textContent=v}}
 const first=()=>S.tmr.filter(x=>x.end).sort((a,b)=>a.end-b.end)[0];
 const bar=()=>{const x=first();return x?`<button class="tmc" data-act="tmopen" data-v="t" aria-label="${esc(t('Timer')+': '+name(x))}">${ic('timer')}<b data-tml="${x.id}">${fmt(left(x))}</b></button>`:''};

 /* ================= stopwatch ================= */
 const swv=()=>S.sw.acc+(S.sw.at?Date.now()-S.sw.at:0),sfmt=ms=>{const c=Math.floor(ms/10),s=Math.floor(c/100),h=Math.floor(s/3600);return`${h?h+':'+two(Math.floor(s/60)%60):two(Math.floor(s/60))}:${two(s%60)}<small>,${two(c%100)}</small>`};
 let raf=0;function run(){raf=0;const e=els.get(win_()?.id)?.querySelector('[data-sw]');if(!e)return;e.innerHTML=sfmt(swv());if(S.sw.at&&!win_().min)raf=requestAnimationFrame(run)}

 /* ================= the window ================= */
 const PRE_=[1,3,5,10,15,25,45,60];
 const ringSvg=x=>`<svg class="tmg" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="31"/><circle class="v" cx="36" cy="36" r="31" pathLength="100" data-tmr="${x.id}" style="stroke-dashoffset:${(100-left(x)/x.ms*100).toFixed(1)}"/></svg>`;
 function timers(){const q=(k,n,max)=>`<label><input type="number" inputmode="numeric" min="0" max="${max}" data-q="${k}" data-dr="tm${k}" value="${esc(DR['tm'+k]||'')}" placeholder="0"><span class="mute small">${t(n)}</span></label>`;
  return`<div class="tml" data-scroll>${S.tmr.length?`<div class="tmt">${S.tmr.map(x=>`<section class="tmx${x.end?'':' off'}">${ringSvg(x)}<div class="grow"><b class="tmn" data-tml="${x.id}">${fmt(left(x))}</b><span class="cut">${esc(name(x))}</span><small class="mute">${x.end?t('Rings at {n}',{n:at_(x.end)}):t('Paused')}</small></div><div class="tmb">${btn('tmhold',x.end?'pause':'go',t(x.end?'Pause':'Continue')+': '+name(x),`data-v="${x.id}"`)}<button class="ic" data-act="tmmore" data-v="${x.id}" aria-label="${esc(t('1 more minute')+': '+name(x))}">+1</button>${btn('tmdel','trash',t('Delete')+': '+name(x),`data-v="${x.id}"`)}</div></section>`).join('')}</div>`:''}
  <section class="tmf"><h2>${t(S.tmr.length?'One more timer':'New timer')}</h2><div class="tmp">${PRE_.map(n=>`<button data-act="tmpre" data-v="${n}">${n==60?t('1 hour'):t('{n} min',{n})}</button>`).join('')}</div><div class="tmq" data-enter="tmadd">${q('h','hours',99)}${q('m','minutes',999)}${q('s','seconds',999)}<label class="grow"><input data-q="n" data-dr="tmn" maxlength="60" value="${esc(DR.tmn||'')}" placeholder="${t('For example: tea')}"><span class="mute small">${t('Name')}</span></label><button class="p" data-act="tmadd">${ic('go')}<span>${t('Start')}</span></button></div></section></div>`}
 function stop_(){const w=S.sw,on=!!w.at,L=w.laps,part=L.map((v,i)=>v-(L[i-1]||0)),best=L.length>2?Math.min(...part):-1,worst=L.length>2?Math.max(...part):-1;
  return`<div class="tms"><b class="swt" data-sw role="timer">${sfmt(swv())}</b><div class="row"><button data-act="${on?'swlap':'swzero'}" ${on||swv()?'':'disabled'}>${ic(on?'flag':'undo')}<span>${t(on?'Lap':'Set to zero')}</span></button><button class="p" data-act="swgo">${ic(on?'pause':'go')}<span>${t(on?'Stop':swv()?'Continue':'Start')}</span></button></div></div><div class="tml swl" data-scroll>${L.map((v,i)=>`<div class="${part[i]==best?'best':part[i]==worst?'worst':''}"><span class="mute">${t('Lap {n}',{n:i+1})}</span><b>${sfmt(part[i])}</b><small class="mute">${part[i]==best?t('fastest'):part[i]==worst?t('slowest'):''}</small><span class="mute">${sfmt(v)}</span></div>`).reverse().join('')}</div>`}
 function alarms(){return`<div class="tml" data-scroll>${S.alm.length?[...S.alm].sort((a,b)=>a.t.localeCompare(b.t)).map(x=>`<div class="alr${x.on||x.z?'':' off'}" data-alm="${x.id}"><button data-act="aledit" data-v="${x.id}"><b class="tmn">${hm(x.t)}</b><span class="grow"><span class="cut">${esc(x.n||t('Alarm'))}</span><small class="mute">${esc(days(x))}</small>${x.z||x.on?`<small class="mute" data-tma="${x.z||x.at}">${until(x.z||x.at)}</small>`:''}</span></button>${x.z?`<button data-act="alnoz" data-v="${x.id}">${t('End snooze')}</button>`:''}<input type="checkbox" role="switch" data-alarm="${x.id}" ${x.on?'checked':''} aria-label="${esc(hm(x.t)+' '+x.n)}"></div>`).join(''):`<div class="szw">${orb('bell')}<h2>${t('No alarm yet')}</h2></div>`}</div><div class="szf"><p class="mute small grow">${t(WinApp.on?'It rings only while the computer is on, awake, and this app runs.':'It rings only while the computer is awake and this page is open.')}</p><button class="p" data-act="aledit">${ic('plus')}<span>${t('New alarm')}</span></button></div>`}
 function view(w){const tab=/^[sa]$/.test(w.a.cat)?w.a.cat:'t';return`<div class="sz tm"><div class="szx"><div class="seg" role="group" aria-label="${t('Timer and alarm')}">${[['t','Timer','timer'],['s','Stopwatch','clock'],['a','Alarm','bell']].map(([k,n,i])=>`<button data-act="tmtab" data-v="${k}" aria-pressed="${tab==k}">${ic(i)}<span class="cut">${t(n)}</span></button>`).join('')}</div>${btn('tmset','tune',t('Sound and snooze'))}</div>${tab=='t'?timers():tab=='s'?stop_():alarms()}</div>`}
 const after=()=>{if(S.sw.at&&!raf)raf=requestAnimationFrame(run)};

 /* the small card on the desktop */
 function card(){const o=soonest(),l=[...S.tmr].sort((a,b)=>!a.end-!b.end||left(a)-left(b)).slice(0,3);return`<div class="wh"><button class="wtt" data-act="tmopen" data-v="t"><h2>${t('Timer')}</h2></button>${btn('tmopen','bell',t('Alarm'),'data-v="a"')}</div>${l.length?l.map(x=>`<div class="wtm"><b data-tml="${x.id}">${fmt(left(x))}</b><span class="cut mute small">${esc(name(x))}</span>${btn('tmhold',x.end?'pause':'go',t(x.end?'Pause':'Continue')+': '+name(x),`data-v="${x.id}"`)}${btn('tmdel','x',t('Delete')+': '+name(x),`data-v="${x.id}"`)}</div>`).join(''):`<div class="wtp">${[5,10,25,45].map(n=>`<button data-act="tmpre" data-v="${n}">${t('{n} min',{n})}</button>`).join('')}</div>`}${o?`<button class="wev" data-act="tmopen" data-v="a">${ic('bell')}<span class="cut">${esc(o.x.n||t('Alarm'))}</span><small class="mute">${[iso(new Date(o.at))==T()?'':iso(new Date(o.at))==T(1)?t('Tomorrow'):DAY((new Date(o.at).getDay()+6)%7),at_(o.at)].filter(Boolean).join(' ')}</small></button>`:''}`}

 const open=v=>openWin('time',{cat:v}),num=k=>Math.max(0,Math.floor(+DR['tm'+k]||0));
 const acts={tmopen:e=>open(e.dataset.v),tmtab(e){const w=winOf(e);w.a.cat=e.dataset.v;drawBody(w);saveSoon()},tmset:()=>openWin('settings',{cat:'time'}),tmpre:e=>add(e.dataset.v*6e4),
  tmadd(){if(add(((num('h')*60+num('m'))*60+num('s'))*1000,DR.tmn||'')){for(const k of'hmsn')draft('tm'+k,'');done()}},tmhold:e=>hold(find_('tmr',e.dataset.v)),tmmore:e=>more(find_('tmr',e.dataset.v),6e4),tmdel(e){const x=find_('tmr',e.dataset.v);if(x)drop_('tmr',x,name(x))},
  tmstop:e=>off(+e.dataset.n),tmagain(e){const o=Q[+e.dataset.n];off(+e.dataset.n);if(o)add(6e4,o.nm)},tmsnooze(e){const o=Q[+e.dataset.n],x=o&&find_('alm',o.id);off(+e.dataset.n);if(!x)return;x.z=Date.now()+S.tmsnz*6e4;done();say(t('It rings again at {n}.',{n:at_(x.z)}))},tmtry:()=>src?hush():play(false),
  aledit:e=>edit(find_('alm',e.dataset.v)),alnoz(e){const x=find_('alm',e.dataset.v);if(x){x.z=0;done()}},
  swgo(){const w=S.sw;if(w.at){w.acc+=Date.now()-w.at;w.at=0}else w.at=Date.now();done()},swlap(){if(S.sw.at&&S.sw.laps.length<99){S.sw.laps.push(swv());done()}},swzero(){const was=S.sw;S.sw={at:0,acc:0,laps:[]};done();if(was.laps.length)say(t('The stopwatch is back at zero'),()=>{S.sw=was;done()})}};
 const menuOf=id=>{const x=find_('alm',id);return x?[{n:t('Edit'),i:'edit',f:()=>edit(x)},{n:t(x.on?'Switch off':'Switch on'),i:'power',f:()=>flip(x,!x.on)},{n:t('Delete'),i:'trash',f:()=>drop_('alm',x,hm(x.t))}]:null};
 /* the clock of the computer may have been set differently since */
 for(const x of S.alm)if(x.on&&x.at>Date.now())x.at=next(x);
 const setVol=v=>{S.tmvol=v;if(vol&&src){vol.gain.cancelScheduledValues(0);vol.gain.value=loud()}saveSoon()};
 return{view,after,acts,bar,card,menuOf,flip:(id,on)=>flip(find_('alm',id),on),open,dur,tick,setVol,volRow:()=>`<div class="row"><input type="range" data-tmv min="0" max="100" step="5" value="${S.tmvol}" aria-label="${t('Volume of the alarm')}"><span class="mute small">${S.tmvol}%</span><button data-act="tmtry">${ic('vol')}<span>${t('Listen')}</span></button></div>`,get ringing(){return Q.length}}
})();
V.time=w=>Tmr.view(w);
