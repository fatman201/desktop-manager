'use strict';
/* The calendar window: month, week and day, the form of an event, dragging, reminders, .ics files.
   How events repeat and change is in js/events.js (Ev). `sel` = the chosen day, `off` = months from now (js/apps.js). */
const HOUR=46,evAt=k=>{const i=String(k).lastIndexOf('@'),v=S.ev.find(v=>v.id==k.slice(0,i));return v&&{v,d:k.slice(i+1),e:Ev.add(k.slice(i+1),Ev.span(v)),key:k}};
const tm=a=>clock(new Date(2000,0,1,+a.slice(0,2),+a.slice(3))),evCol=v=>`data-ec="${v.c}"`,series=v=>Ev.isSeries(S.ev,v);
/* when an occurrence is, in words; day: leave out the date on that day */
function evWhen(o,day){const v=o.v,D=d=>d==day?'':long(d),a=[D(o.d),v.a&&tm(v.a)].filter(Boolean).join(' '),b=[o.e==o.d?'':D(o.e),v.a&&tm(v.b)].filter(Boolean).join(' ');return v.a?(a==b?a:a+' – '+b):[a,b].filter(Boolean).join(' – ')||t('All day')}
/* day → its events */
function evMap(from,to){const m={};for(const o of Ev.between(S.ev,from,to))for(let d=o.d<from?from:o.d;d<=o.e&&d<=to;d=Ev.add(d,1))(m[d]??=[]).push(o);return m}
const calDays=()=>S.calv=='d'?[sel]:Array.from({length:7},(_,i)=>Ev.add(sel,i-Ev.wd(Ev.dn(sel))));
const offOf=d=>{const n=new Date();return(+d.slice(0,4)-n.getFullYear())*12+ +d.slice(5,7)-1-n.getMonth()};
function calGo(d){if(!Ev.isDay(d))d=T();sel=d;off=offOf(d);const w=S.wins.find(w=>w.app=='cal');w?drawBody(w):0;openWin('cal')}

/* ---- what is drawn ---- */
const chip=(o,d,x='')=>`<small class="cut ec" data-act="ev" data-ev="${o.key}" data-v="${o.key}" ${evCol(o.v)} aria-description="${esc(o.v.t+', '+evWhen(o))}">${o.v.a&&o.d==d&&!x?tm(o.v.a)+' ':''}${esc(o.v.t)}</small>`;
const tchip=x=>`<small class="cut tc">${esc(x.t)}</small>`;
function calTitle(){const o={month:'long',year:'numeric'};if(S.calv=='m'){const m=new Date();m.setDate(1);m.setMonth(m.getMonth()+off);return m.toLocaleDateString(locale(),o)}
 if(S.calv=='d')return long(sel,{weekday:'long',year:'numeric',month:'long',day:'numeric'});const[a,,,,,,b]=calDays();return new Intl.DateTimeFormat(locale(),{year:'numeric',month:'short',day:'numeric'}).formatRange(new Date(a+'T12:00'),new Date(b+'T12:00'))}
function month(){const n=new Date(),m=new Date(n.getFullYear(),n.getMonth()+off,1),y=m.getFullYear(),o=m.getMonth(),N=new Date(y,o+1,0).getDate(),wd=[0,1,2,3,4,5,6].map(i=>new Date(2024,0,1+i).toLocaleDateString(locale(),{weekday:'short'})),E=evMap(iso(m),iso(new Date(y,o,N)));
 /* as many lines as fit into a day at this window size */
 const w=S.wins.find(w=>w.app=='cal'),h=w?rect(w)[3]:620,fit=Math.max(2,Math.floor(((h-180)/6-32)/19));
 let r=wd.map(w=>`<b>${w}</b>`).join('')+'<span></span>'.repeat((m.getDay()+6)%7);
 for(let i=1;i<=N;i++){const k=iso(new Date(y,o,i)),l=S.tasks.filter(x=>x.d==k&&!x.done),e=E[k]||[],c=[...e.map(x=>chip(x,k)),...l.map(tchip)],q=[e.length&&(e.length==1?t('1 event'):t('{n} events',{n:e.length})),l.length==1?t('1 task'):t('{n} tasks',{n:l.length})].filter(Boolean).join(', ');
  r+=`<button class="day${k==T()?' today':''}" data-act="day" data-d="${k}" aria-pressed="${k==sel}" aria-label="${long(k,{weekday:'long',month:'long',day:'numeric'})}, ${q}"><span>${i}</span>${c.slice(0,c.length>fit?fit-1:fit).join('')}${c.length>fit?`<small class="mo">${t('+{n} more',{n:c.length-fit+1})}</small>`:''}</button>`}
 return r}
/* the timed events of a day, side by side where they overlap: [occurrence, from, to, column, columns] in minutes */
function lanes(l,d){const p=l.map(o=>[o,o.d<d?0:Ev.mins(o.v.a),o.e>d?1440:Ev.mins(o.v.b)]).map(([o,a,b])=>[o,a,b,Math.max(b,a+26)]).sort((x,y)=>x[1]-y[1]||y[2]-x[2]),out=[];let g=[],end=-1;
 const done=()=>{const n=Math.max(0,...g.map(x=>x[1]))+1;for(const[q,c]of g)out.push([q[0],q[1],q[2],c,n]);g=[]};
 for(const q of p){if(q[1]>=end&&g.length)done();const busy=new Set(g.filter(([z])=>z[3]>q[1]).map(x=>x[1]));let c=0;while(busy.has(c))c++;g.push([q,c]);end=Math.max(g.length>1?end:0,q[3])}done();return out}
const inRow=o=>!o.v.a||Ev.span(o.v)>1||Ev.span(o.v)==1&&o.v.b>=o.v.a; /* all day, or a whole day and more */
function week(){const D=calDays(),E=evMap(D[0],D[D.length-1]),n=new Date(),now=(n.getHours()*60+n.getMinutes())/60*HOUR;
 return`<div class="wk pg" style="--n:${D.length}"><div class="wkh"><i></i>${D.map(d=>`<button data-act="cday" data-d="${d}" class="${d==T()?'today':''}" aria-pressed="${d==sel}" aria-label="${long(d,{weekday:'long',month:'long',day:'numeric'})}"><small>${long(d,{weekday:'short'})}</small><b>${+d.slice(8)}</b></button>`).join('')}</div>
 <div class="wka" data-scroll><i>${t('All day')}</i>${D.map(d=>`<div data-d="${d}">${(E[d]||[]).filter(inRow).map(o=>chip(o,d,1)).join('')}${S.tasks.filter(x=>x.d==d&&!x.done).map(tchip).join('')}</div>`).join('')}</div>
 <div class="wkg" data-scroll><div class="wkt">${Array.from({length:24},(_,h)=>`<i style="top:${h*HOUR}px">${h?tm(String(h).padStart(2,'0')+':00'):''}</i>`).join('')}</div>${D.map(d=>`<div class="wkc" data-act="cslot" data-d="${d}">${d==T()?`<hr style="top:${now}px">`:''}${lanes((E[d]||[]).filter(o=>!inRow(o)),d).map(([o,a,b,c,m])=>`<button class="ev" data-act="ev" data-ev="${o.key}" data-v="${o.key}" ${evCol(o.v)} style="top:${a/60*HOUR}px;height:${Math.max(20,(b-a)/60*HOUR-2)}px;left:${c/m*100}%;width:calc(${100/m}% - 3px)" aria-description="${esc(o.v.t+', '+evWhen(o))}"><b>${esc(o.v.t)}</b><small>${evWhen(o,d)}${o.v.p?', '+esc(o.v.p):''}</small>${o.e==d||o.e==Ev.add(d,1)&&o.v.b=='00:00'?'<i class="evr"></i>':''}</button>`).join('')}</div>`).join('')}</div></div>`}
const evItem=(o,d)=>`<div class="item evi" data-id="${o.key}"><i class="dot" ${evCol(o.v)}></i><button class="t" data-act="ev" data-ev="${o.key}" data-v="${o.key}"><span>${esc(o.v.t)}<small class="mute">${esc([evWhen(o,d),o.v.p].filter(Boolean).join(', '))}</small></span></button>${series(o.v)?`<span class="mute" role="img" aria-label="${t('Repeats')}">${ic('rep')}</span>`:''}${btn('evdel','trash',t('Delete')+': '+o.v.t,`data-v="${o.key}"`)}</div>`;
V.cal=()=>{const E=evMap(sel,sel)[sel]||[],l=S.tasks.filter(x=>x.d==sel),nav={m:['Previous month','Next month'],w:['Previous week','Next week'],d:['Previous day','Next day']}[S.calv];
 return`<div class="calw v-${S.calv}"><div class="calm"><div class="head"><h1>${calTitle()}</h1><div class="row"><div class="seg">${[['m','Month'],['w','Week'],['d','Day']].map(([v,n])=>`<button data-act="cview" data-v="${v}" aria-pressed="${S.calv==v}">${t(n)}</button>`).join('')}</div>${btn('turn','left',t(nav[0]),'data-n="-1"')}<button data-act="turn" data-n="0">${t('Today')}</button>${btn('turn','right',t(nav[1]),'data-n="1"')}${btn('cmenu','dots',t('Calendar files'))}</div></div><div class="view">${S.calv=='m'?`<div class="month pg">${month()}</div>`:week()}</div></div>
 <section class="col cals"><div class="head"><h2>${long(sel,{weekday:'long',month:'long',day:'numeric'})}</h2></div><div><button class="p" data-act="evnew">${ic('plus')}${t('New event')}</button></div><div>${E.map(o=>evItem(o,sel)).join('')||none(t('No events on this day.'))}</div><h3>${t('Tasks')}</h3>${quick('cal',sel)}<div>${l.map(x=>task(x,0)).join('')||none(t('No tasks on this day.'))}</div></section></div>`};
/* after drawing: the hours start at a useful place the first time */
let calAtTop='';
function calAfter(w){const g=els.get(w.id)?.querySelector('.wkg');if(!g){calAtTop='';return}const k=w.id+S.calv;if(calAtTop==k)return;calAtTop=k;const D=calDays(),f=Ev.between(S.ev,D[0],D[D.length-1]).filter(o=>!inRow(o)).map(o=>Ev.mins(o.v.a)),n=new Date(),at=Math.min(...f,D.includes(T())?n.getHours()*60:480,480+240*(!f.length));g.scrollTop=Math.max(0,at/60*HOUR-24)}
/* the next or previous month, week or day slides in */
function turn(n){const w=S.wins.find(w=>w.app=='cal'),e=w&&els.get(w.id);if(!w)return;if(!n)return drawBody(w);const old=e.querySelector('.pg:not(.out)'),at=old?.querySelector('.wkg')?.scrollTop,s=Math.sign(n);
 if(S.calv=='m')off+=n;else{sel=Ev.add(sel,n*(S.calv=='w'?7:1));off=offOf(sel)}
 drawBody(w);if(!S.motion||!old)return;const m=e.querySelector('.pg'),o={duration:320,easing:'cubic-bezier(.25,.8,.25,1)'};old.classList.add('out');old.inert=true;m.parentNode.append(old);const g=old.querySelector('.wkg');if(g)g.scrollTop=at;m.animate([{transform:`translateX(${s*100}%)`},{transform:'none'}],o);old.animate([{transform:'none'},{transform:`translateX(${-s*100}%)`}],o).onfinish=()=>old.remove()}

/* ---- changing events, each time with Undo ---- */
function evDo(f,msg){const was=JSON.stringify(S.ev),at=[sel,off];f();save();refresh();say(t(msg),()=>{S.ev=Ev.cleanAll(parse(was));[sel,off]=at;save();refresh()})}
/* which ones? only = 'this' is offered only when it makes sense */
function evScope(o,title,then,one=true){const me=find('ev',o.v.id),s=me?.of?find('ev',me.of):me,first=s&&!Ev.before(s,me.of?me.at:o.d);
 ask({title:t(title),note:t('“{n}” repeats. Which ones do you mean?',{n:o.v.t}),stack:1,more:[one&&{n:t('Only this one'),f:()=>then('this')},!first&&{n:t('This and later ones'),f:()=>then('later')},{n:t('All of them'),f:()=>then('all')}].filter(Boolean)})}
function evDel(key){const o=evAt(key);if(!o)return;const go=s=>evDo(()=>Ev.remove(S.ev,o.v.id,o.d,s),'Event deleted');series(o.v)?evScope(o,'Delete repeating event',go):go('all')}
/* moves an occurrence: dd days and dm minutes later, dl minutes longer */
function evMove(key,dd,dm=0,dl=0){const o=evAt(key);if(!o||!dd&&!dm&&!dl)return;const v=o.v;let P={dd,a:v.a,b:v.b,span:Ev.span(v)};
 if(v.a){const s=Ev.mins(v.a)+dm,len=Math.max(0,P.span*1440+Ev.mins(v.b)-Ev.mins(v.a)+dl),e=((s%1440)+1440)%1440+len;P={dd:dd+Math.floor(s/1440),a:Ev.hm(((s%1440)+1440)%1440),b:Ev.hm(e%1440),span:Math.floor(e/1440)}}
 const go=s=>evDo(()=>{const n=Ev.change(S.ev,v.id,o.d,{T:P},s);if(n&&sel==o.d&&P.dd){sel=Ev.add(o.d,P.dd);if(S.calv=='m')off=offOf(sel)}},dl?'Event changed':'Event moved');series(v)?evScope(o,'Move repeating event',go):go('this')}
const evMenu=key=>{const o=evAt(key);return o&&[{n:t('Edit'),i:'edit',f:()=>evForm(o)},{n:t('Delete'),i:'trash',f:()=>evDel(key)}]};

/* ---- the form ---- */
const REM=[-1,0,5,10,15,30,60,120,1440,2880,10080];
const remText=m=>m<0?t('No reminder'):!m?t('When it starts'):m%10080==0?t('{n} weeks before',{n:m/10080}):m%1440==0?t('{n} days before',{n:m/1440}):m%60==0?t('{n} hours before',{n:m/60}):t('{n} minutes before',{n:m});
const NTH={1:'first',2:'second',3:'third',4:'fourth',5:'fifth','-1':'last'},wname=(i,w='long')=>new Date(2024,0,1+i).toLocaleDateString(locale(),{weekday:w});
const nthOf=d=>{const k=+d.slice(8);return Math.ceil(k/7)>4?-1:Math.ceil(k/7)};
const repKind=(r,d)=>!r?'':r.f=='w'&&r.n==1?(r.by.length==1&&r.by[0]==Ev.wd(Ev.dn(d))?'w':'days'):r.f=='w'&&r.n==2?'w2':r.n==1?(r.f=='m'&&r.nth?'mn':r.f):'x';
/* the rule in words, for one this form can't build */
const repText=r=>t({d:'Every {n} days',w:'Every {n} weeks',m:'Every {n} months',y:'Every {n} years'}[r.f],{n:r.n})+(r.f=='w'?': '+r.by.map(b=>wname(b,'short')).join(', '):'');
/* o: an occurrence to edit, or null with the values of a new one */
function evForm(o,init={}){const v=o?.v,x={t:'',d:sel,a:'',b:'',e:'',p:'',n:'',c:'auto',m:-1,r:null,...v,...init};if(o){x.d=o.d;x.e=o.e}x.e||=x.d;
 const s=v?.of?find('ev',v.of):v,r0=s?.r||null,kind=repKind(r0,v?.of?v.at:x.d),nx=new Date(Date.now()+36e5),H=String(nx.getHours()||23).padStart(2,'0')+':00',a=x.a||H,b=x.b||Ev.hm((Ev.mins(a)+60)%1440);
 const fld=(k,l,h)=>`<label><span class="mute">${t(l)}</span>${h.replace('$',`data-e="${k}"`)}</label>`,opt=(l,c)=>l.map(([v,n])=>`<option value="${v}" ${v==c?'selected':''}>${esc(n)}</option>`).join('');
 const cols={auto:'As the background',blue:'Blue',teal:'Turquoise',green:'Green',yellow:'Yellow',orange:'Orange',red:'Red',pink:'Pink',purple:'Purple',gray:'Gray'};
 const html=`<div class="evf col">${fld('t','Title',`<input $ value="${esc(x.t)}" maxlength="300">`)}
 <label class="ck"><input type="checkbox" data-e="all" ${v&&!v.a?'checked':''}><span class="grow">${t('All day')}</span></label>
 <div class="two">${fld('d','Starts',`<input $ type="date" value="${x.d}" min="1900-01-01" max="2199-12-31">`)}<label class="evtm"><span class="mute">${t('Start time')}</span><input data-e="a" type="time" value="${a}"></label></div>
 <div class="two">${fld('e','Ends',`<input $ type="date" value="${x.a||v?x.e:Ev.add(x.d,b<a?1:0)}" min="1900-01-01" max="2199-12-31">`)}<label class="evtm"><span class="mute">${t('End time')}</span><input data-e="b" type="time" value="${b}"></label></div>
 ${fld('r','Repeat',`<select $>${opt([['',t('Does not repeat')],['d',t('Every day')],['w',t('Every week')],['w2',t('Every two weeks')],['m',t('Every month')],['mn',''],['y',t('Every year')],['days',t('On chosen days')],...(kind=='x'?[['x',repText(r0)]]:[])],kind)}</select>`)}
 <div class="wds" role="group" aria-label="${t('On chosen days')}">${[0,1,2,3,4,5,6].map(i=>`<button type="button" class="ic" data-act="wday" data-v="${i}" aria-pressed="${!!(r0?.f=='w'?r0.by:[Ev.wd(Ev.dn(x.d))]).includes(i)}" aria-label="${wname(i)}">${esc(wname(i,'short').replace('.',''))}</button>`).join('')}</div><p class="mute small rhint"></p>
 <div class="two ends">${fld('end','Repeating ends',`<select $>${opt([['',t('Never')],['until',t('On a day')],['count',t('After a number of times')]],r0?.until?'until':r0?.count?'count':'')}</select>`)}<label class="unt"><span class="mute">${t('Last day')}</span><input data-e="until" type="date" value="${r0?.until||Ev.add(x.d,90)}" max="2199-12-31"></label><label class="cnt_"><span class="mute">${t('Times')}</span><input data-e="count" type="number" min="1" max="999" value="${r0?.count||10}"></label></div>
 ${fld('p','Place',`<input $ value="${esc(x.p)}" maxlength="300">`)}${fld('n','Note',`<textarea $ rows="3" maxlength="5000">${esc(x.n)}</textarea>`)}
 <div><p class="mute">${t('Color')}</p><div class="ecs" role="group" aria-label="${t('Color')}">${Ev.COLORS.map(c=>`<button type="button" class="ic" data-act="ecol" data-v="${c}" data-ec="${c}" aria-pressed="${c==x.c}" aria-label="${t(cols[c])}"></button>`).join('')}</div></div>
 ${fld('m','Reminder',`<select $>${opt([...new Set([...REM,x.m])].sort((a,b)=>a-b).map(m=>[m,remText(m)]),x.m)}</select>`)}<p class="mute small mhint"></p></div>`;
 const Q=k=>$('dlg').querySelector(`[data-e="${k}"]`);let was={d:x.d,a};
 const read=()=>{const all=Q('all').checked,d=Q('d').value,k=Q('r').value,by=[...$('dlg').querySelectorAll('.wds [aria-pressed=true]')].map(b=>+b.dataset.v),end=Q('end').value;
  const z={t:Q('t').value.trim(),d,a:all?'':Q('a').value,e:Q('e').value,b:all?'':Q('b').value,p:Q('p').value.trim(),n:Q('n').value.trim(),c:$('dlg').querySelector('.ecs [aria-pressed=true]').dataset.v,m:+Q('m').value,r:null,by,k};
  if(k&&Ev.isDay(d))z.r=k=='x'?{...r0}:{f:{d:'d',w:'w',w2:'w',days:'w',m:'m',mn:'m',y:'y'}[k],n:k=='w2'?2:1,by:k=='w'?[Ev.wd(Ev.dn(d))]:/^(w2|days)$/.test(k)?by:[],nth:k=='mn'?(r0?.nth==-1&&+d.slice(8)+7>Ev.days(+d.slice(0,4),+d.slice(5,7)-1)?-1:nthOf(d)):0};
  if(z.r){z.r.until=end=='until'?Q('until').value:'';z.r.count=end=='count'?+Q('count').value:0}return z};
 const sync=g=>{const f=$('dlg').querySelector('.evf');if(!f)return;const k=g?.dataset?.e;
  /* the end keeps its distance from the start */
  if((k=='d'||k=='a')&&Ev.isDay(Q('d').value)&&Ev.isDay(Q('e').value)&&Q('a').value){const len=(Ev.dn(Q('e').value)-Ev.dn(was.d))*1440+(Q('all').checked?0:Ev.mins(Q('b').value||was.a)-Ev.mins(was.a));if(len>=0){const n=(Q('all').checked?0:Ev.mins(Q('a').value))+len;Q('e').value=Ev.add(Q('d').value,Math.floor(n/1440));if(!Q('all').checked)Q('b').value=Ev.hm(n%1440)}
   if(k=='d'&&!r0){const o=Ev.wd(Ev.dn(was.d)),l=[...f.querySelectorAll('.wds button')];if(l.filter(b=>b.ariaPressed=='true').length==1&&l[o].ariaPressed=='true'){l[o].ariaPressed='false';l[Ev.wd(Ev.dn(Q('d').value))].ariaPressed='true'}}
   was={d:Q('d').value,a:Q('a').value}}
  const z=read(),d=z.d,ok=Ev.isDay(d);f.classList.toggle('allday',Q('all').checked);f.classList.toggle('rep',!!z.k);f.classList.toggle('pick7',/^(w2|days)$/.test(z.k));f.dataset.end=Q('end').value;
  if(ok)Q('r').querySelector('[value=mn]').textContent=t('Every month, the {n} {w}',{n:t(NTH[nthOf(d)]),w:wname(Ev.wd(Ev.dn(d)))});
  f.querySelector('.rhint').textContent=!ok?'':z.k=='m'&&+d.slice(8)>28?t('Months without a day {n} are left out.',{n:+d.slice(8)}):z.k=='y'&&d.slice(5)=='02-29'?t('Only in leap years.'):'';
  f.querySelector('.mhint').textContent=z.m<0?'':[t('It reminds you only while this app is running.'),!z.a&&t('Whole days are counted from 9 in the morning.'),!S.ntOn&&t('Notifications are turned off in Settings, so it stays silent now.')].filter(Boolean).join(' ')};
 ask({title:o?t('Edit event'):t('New event'),wide:1,on:sync,fields:[{k:'ev',type:'raw',html}],del:o&&(()=>evDel(o.key)),
  save(){const z=read();if(!z.t)return t('Give the event a title.');if(!Ev.isDay(z.d)||!Ev.isDay(z.e))return t('Choose the day it starts and ends.');if(!Q('all').checked&&(!z.a||!z.b))return t('Choose the time it starts and ends.');if(z.e+z.b<z.d+z.a)return t('It ends before it starts.');
   if(z.r){if(/^(w2|days)$/.test(z.k)&&!z.by.length)return t('Choose at least one day of the week.');if(Q('end').value=='until'&&(!Ev.isDay(z.r.until)||z.r.until<z.d))return t('The last day can’t be before the first one.');if(Q('end').value=='count'&&!(z.r.count>=1&&z.r.count<=999&&Number.isInteger(z.r.count)))return t('Enter a number from 1 to 999.')}
   const sp=Ev.dn(z.e)-Ev.dn(z.d);if(z.r&&sp>=({d:1,w:7,m:28,y:365})[z.r.f]*z.r.n&&sp>0)return t('It lasts longer than the time until it repeats.');
   if(z.m>=0)WinApp.askNotes();
   if(!o){const n=Ev.fit(Ev.clean({...z,id:uid()}));S.ev.push(n);sel=n.d;off=offOf(sel);form.after=()=>evLate(n);return}
   const P={};for(const k of['t','p','n','c','m'])if(z[k]!=v[k])P[k]=z[k];if(z.d!=o.d||z.e!=o.e||z.a!=v.a||z.b!=v.b)P.T={dd:Ev.dn(z.d)-Ev.dn(o.d),a:z.a,b:z.b,span:sp};
   /* a rule that only follows the moved day is not a new rule */
   const same=kind==z.k&&(z.r?.until||'')==(r0?.until||'')&&(z.r?.count||0)==(r0?.count||0)&&(!/^(w2|days)$/.test(z.k)||String(z.by)==String(r0.by));if(!same)P.r=z.r&&Ev.cleanRule(z.r,z.d);
   if(!Object.keys(P).length)return null;const go=s=>evDo(()=>{const n=Ev.change(S.ev,v.id,o.d,P,s);if(n&&P.T){sel=s=='all'?Ev.add(o.d,P.T.dd):n.d;off=offOf(sel)}if(n)evLate(n)},'Event changed');
   form.after=()=>series(v)?evScope(o,'Change repeating event',go,!('r'in P)):go('this');return null}});
 sync()}
/* says so when the reminder of the next occurrence can't come any more */
function evLate(v){if(v.m<0||!S.ntOn)return;const n=Date.now(),s=o=>new Date(o.d+'T'+(o.v.a||'09:00')).getTime(),o=Ev.near(v,T());if(s(o)>n&&s(o)-v.m*6e4<n-6e4)toast(t('The time of this reminder has passed already. Choose a shorter one if you still need it.'),{title:v.t,kind:'late',ms:8000})}

/* ---- reminders: looked at every 10 seconds while this page runs ---- */
let remAt=0;
function remTick(force){const now=Date.now();if(now-remAt<1e4&&!force)return;remAt=now;const last=Math.min(S.rem||now,now);S.rem=now;if(!S.ntOn||!S.ev.length)return;let hit=false;
 for(const v of S.ev){if(v.m<0)continue;const from=Ev.dn(iso(new Date(last)))-1,to=Ev.dn(iso(new Date(now+v.m*6e4)))+1;
  for(const n of Ev.starts(v,from,to)){const d=Ev.nd(n),s=new Date(d+'T'+(v.a||'09:00')).getTime(),e=new Date(Ev.add(d,Ev.span(v))+'T'+(v.b||'23:59')).getTime(),at=s-v.m*6e4;if(at<=last||at>now||e<now&&at<now-6e5)continue;hit=true;
   const o={v,d,e:Ev.add(d,Ev.span(v))},w=evWhen(o,T());notify('{n}: {w}',{n:v.t,w:(d==T()?t('Today')+', ':'')+w+(v.p?', '+v.p:'')},'cal:'+d,[],{title:t('Reminder'),stay:true,kind:'rem-'+v.id});WinApp.ping(S.locked?t('Reminder'):`${v.t}: ${w}`)}}
 if(hit)save()}

/* ---- .ics files ---- */
async function icsOut(){if(!S.ev.length)return say(t('There are no events to save yet.'));const n=`${t('Calendar').toLowerCase().normalize('NFD').replace(/[^a-z]/g,'')}-${T()}.ics`,r=await saveOut(n,Ev.write(S.ev));if(r===true)say(t('Calendar file saved. Tasks are not in it.'));else if(r===false)say(t('Not saved'));else say(t('This view can’t save files to your computer.'))}
async function icsIn(f){let r=null;try{if(f.size<2e7)r=Ev.read(await f.text())}catch(e){}if(!r)return say(t('That is not a calendar file (.ics).'));
 const have=new Set(S.ev.flatMap(v=>[v.u,v.id+'@desktop-manager']).filter(Boolean)),old=new Set(r.list.filter(v=>v.u&&have.has(v.u)).map(v=>v.id)),l=r.list.filter(v=>!old.has(v.id)&&!old.has(v.of)),n=r.list.length-l.length;
 const note=[n&&t('{n} are here already and stay as they are.',{n}),r.rules&&t('{n} repeat in a way this calendar does not know. Only their first day is added.',{n:r.rules}),r.zone&&t('{n} times have an unknown time zone and are read as local time.',{n:r.zone}),r.skip&&t('{n} could not be read.',{n:r.skip})].filter(Boolean).join(' ');
 if(!l.length)return toast([t('There is nothing new in this file.'),note].join(' '),{ms:8000});
 ask({title:l.length==1?t('Add 1 event?'):t('Add {n} events?',{n:l.length}),note,ok:t('Add'),save:()=>{evDo(()=>{S.ev.push(...l);const o=Ev.near(l[0],T());sel=o.d;off=offOf(sel)},'Events added');return null}})}
const calMenu=()=>[{n:t('Import a calendar file (.ics)'),i:'upload',f:()=>pickOne('.ics,text/calendar',icsIn)},{n:t('Save as a calendar file (.ics)'),i:'download',f:icsOut}];

/* what clicks do here; js/main.js adds these to the others */
const CalActs={
 ev:e=>{const o=evAt(e.dataset.v);if(o)evForm(o)},evdel:e=>evDel(e.dataset.v),evnew:()=>evForm(null),
 cview(e){const v=e.dataset.v;if(v!='m'&&S.calv=='m'&&offOf(sel)!=off)sel=off?iso(new Date(new Date().getFullYear(),new Date().getMonth()+off,1)):T();S.calv=v;off=offOf(sel);save();calWin()},
 cday(e){sel=e.dataset.d;off=offOf(sel);calWin()},
 cslot(e,m){const y=m.clientY-e.getBoundingClientRect().top,q=clamp(Math.floor(y/HOUR*2)*30,0,1410);sel=e.dataset.d;const n=Math.min(q+60,1439);evForm(null,{d:sel,e:sel,a:Ev.hm(q),b:Ev.hm(n)})},
 cmenu(e){const r=e.getBoundingClientRect();menu(r.right-240,r.bottom+4,calMenu())},
 wday(e){e.ariaPressed=String(e.ariaPressed!='true')},ecol(e){e.parentNode.querySelectorAll('button').forEach(b=>b.ariaPressed=String(b==e))}};

/* ---- dragging an event: to another day, in the week and day views also to another time, or longer at its lower edge ---- */
function evDrag(D,e){const x=e.clientX,y=e.clientY;
 if(!D.g){const r=D.e.getBoundingClientRect();D.timed=D.e.classList.contains('ev');D.o=evAt(D.key);D.from=D.e.closest('[data-d]')?.dataset.d||D.o.d;D.box=D.e.closest('.wkg');D.s0=D.box?.scrollTop||0;
  if(D.timed){D.g=D.e.cloneNode(true);D.g.classList.add('mv');D.top=D.e.offsetTop;D.h=D.e.offsetHeight;D.e.classList.add('gone')}
  else{D.g=D.e.cloneNode(true);D.g.className='evg';D.g.style.cssText=`left:${r.left}px;top:${r.top}px;width:${Math.max(r.width,60)}px`;$('os').append(D.g);D.r=r}}
 D.g.removeAttribute('data-act');
 if(!D.timed){D.g.style.transform=`translate(${x-D.x}px,${y-D.y}px)`;const z=document.elementFromPoint(x,y)?.closest('.calw [data-d]');if(z!=D.z){D.z?.classList.remove('over');D.z=z;z?.classList.add('over')}return}
 const b=D.box,q=b.getBoundingClientRect();if(y<q.top+24)b.scrollTop-=12;else if(y>q.bottom-24)b.scrollTop+=12;
 const c=D.rs?D.e.parentNode:[...b.querySelectorAll('.wkc')].find(c=>{const r=c.getBoundingClientRect();return x>=r.left&&x<r.right})||D.z||D.e.parentNode;D.z=c;if(D.g.parentNode!=c)c.append(D.g);
 const dm=Math.round((y-D.y+b.scrollTop-D.s0)/HOUR*4)*15,v=D.o.v;
 if(D.rs){const len=Ev.mins(v.b)-Ev.mins(v.a)+Ev.span(v)*1440;D.dl=clamp(dm,15-len,1440-Ev.mins(v.a)-len);D.g.style.height=Math.max(20,D.h+D.dl/60*HOUR)+'px';D.g.querySelector('small').textContent=tm(v.a)+' – '+tm(Ev.hm((Ev.mins(v.a)+len+D.dl)%1440))}
 else{const a=Ev.mins(v.a);D.dm=D.o.d<D.from?dm:clamp(dm,-a,1425-a);D.g.style.cssText+=`;left:0;width:calc(100% - 3px);top:${D.top+D.dm/60*HOUR}px`;const n=((a+D.dm)%1440+1440)%1440;D.g.querySelector('small').textContent=tm(Ev.hm(n))}}
function evDrop(d,ok){d.g?.remove();d.e.classList.remove('gone');d.z?.classList.remove('over');if(!ok||!d.o)return;if(d.rs)return evMove(d.key,0,0,d.dl||0);const to=d.z?.dataset.d;if(to)evMove(d.key,Ev.dn(to)-Ev.dn(d.from),d.timed?d.dm||0:0)}
