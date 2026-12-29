'use strict';
/* The desktop itself: messages, dialogs, menus, windows, icons, taskbar, Start, notifications, lock screen. */

/* While a mouse button is down nothing is redrawn from outside: the button under the pointer would be replaced and the click lost */
let down=false,downAt=0;const later_=new Set(),flush_=()=>{const l=[...later_];later_.clear();l.forEach(f=>f())},
 /* a button that stays down without any movement for 8 seconds: its release was missed */
 late_=()=>{if(!later_.size)return;if(down&&Date.now()-downAt<8000)return setTimeout(late_,1000);flush_()},calm=f=>{if(!down)return f();if(!later_.size)setTimeout(late_,1000);later_.add(f)};
/* ---- redraw a part without losing focus, cursor or scroll ---- */
function keep(box,html){
 const a=document.activeElement;let f='',sel=null;
 if(a&&a!=box&&box.contains(a)){const own=a.closest('[data-id]'),q=['act','f','q','v','d','n','k','fs','ic','fq','setq','sq','glass','dim','set','boot','note','text','pc','pcaddr','spq','spk','spvol','ytq','ytk','ytvol','wgq','tidy','clq','tmv','alarm','mxs','gmx'].filter(k=>a.dataset[k]!=null).map(k=>`[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('');
  const i=own&&`[data-id="${CSS.escape(own.dataset.id)}"]`;f=own==a?i+q:(i&&box.contains(own)?i+' ':'')+(q||(own?'':''));if(!q&&own!=a)f='';try{sel=[a.selectionStart,a.selectionEnd]}catch(e){}}
 const at=[...box.querySelectorAll('[data-scroll]')].map(e=>e.scrollTop),top=box.scrollTop;
 /* removing a half changed field reports its change, which may redraw this box in between */
 try{box.innerHTML=html}catch(_){box.innerHTML=html}box.scrollTop=top;
 [...box.querySelectorAll('[data-scroll]')].forEach((e,i)=>{if(at[i])e.scrollTop=at[i]});
 if(f){const e=box.querySelector(f);if(e){e.focus({preventScroll:true});if(sel&&sel[0]!=null)try{e.setSelectionRange(...sel)}catch(_){}}}}

/* ---- toasts ---- */
function toast(text,{title,acts=[],ms=4000,stay,kind}={}){
 if(kind)document.querySelectorAll(`.toast[data-kind="${kind}"]`).forEach(e=>e.remove());
 const e=document.createElement('div');e.className='toast';if(kind)e.dataset.kind=kind;
 e.innerHTML=`<div class="grow">${title?`<b>${esc(title)}</b>`:''}<span>${esc(text)}</span></div><button class="ic x" aria-label="${esc(t('Close'))}">${ic('x')}</button>${acts.length?'<div class="acts"></div>':''}`;
 let tm;const off=()=>{clearTimeout(tm);e.remove()};e.querySelector('.x').onclick=off;
 for(const a of acts){const b=document.createElement(a.href?'a':'button');b.className='b'+(a.p?' p':'');b.textContent=a.n;if(a.href){b.href=a.href;b.target='_blank';b.rel='noopener noreferrer'}b.onclick=()=>{if(!a.hold)off();a.f?.()};e.querySelector('.acts').append(b)}
 $('toasts').append(e);Glass.soon();while($('toasts').children.length>5)$('toasts').firstChild.remove();
 if(!stay)tm=setTimeout(off,ms);return off}
const say=(m,undo)=>toast(m,{kind:'say',ms:undo?7000:3500,acts:undo?[{n:t('Undo'),f:undo}]:[]});

/* ---- notifications: kept in the list even when pop-ups are off ---- */
function notify(k,p={},go='',acts=[],o={}){if(!S.ntOn)return;S.log.unshift({id:uid(),k,p,go,at:Date.now(),read:false});S.log.length=Math.min(S.log.length,50);save();drawBar();drawCenter();
 if(!Game.hold()&&!S.dnd)toast(t(k,p),{title:t('Notification'),kind:'n'+k.length,ms:9000,...o,acts:[...(go?[{n:t('Open'),p:1,f:()=>openKey(go)}]:[]),...acts]})}

/* ---- dialogs ---- */
let form;
function ask(o){form=o;const F=f=>{const a=`data-k="${f.k}"`;
 if(f.type=='raw')return f.html;if(f.type=='icon')return`<div><p class="mute">${t('Icon')}</p><div class="pick" ${a}>${PICK.map(i=>`<button class="ic" data-act="pick" data-v="${i}" aria-label="${i}" aria-pressed="${i==f.v}">${glyph(i)}</button>`).join('')}</div></div>`;
 if(f.type=='checks')return`<div ${a}><p class="mute">${f.label}</p>${f.find?`<input type="search" data-ckf placeholder="${t('Search')}" aria-label="${t('Search')}" style="width:100%;margin:8px 0">`:''}${f.opts.map(([v,n,g])=>`<label class="ck"><input type="checkbox" value="${v}" ${f.v.includes(v)?'checked':''}><span class="grow cut">${esc(n)}</span><span class="mute">${g}</span></label>`).join('')||`<p class="empty">${t('Add an app or website first.')}</p>`}</div>`;
 if(f.type=='select')return`<label><span class="mute">${f.label}</span><select ${a}>${f.opts.map(([v,n])=>`<option value="${v}" ${v==f.v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
 if(f.type=='area')return`<textarea ${a} rows="8" aria-label="${f.label}" readonly>${esc(f.v)}</textarea>`;
 return`<label><span class="mute">${f.label}</span><input ${a} type="${f.type||'text'}" value="${esc(f.v)}" placeholder="${esc(f.ph||'')}" maxlength="1000" ${f.attr||''}>${f.help?`<span class="mute small">${esc(f.help)}</span>`:''}</label>`};
 $('dlg').innerHTML=`<div class="col" data-enter="ok"><h1 id="dt">${esc(o.title)}</h1>${o.note?`<p class="mute">${esc(o.note)}</p>`:''}${(o.fields||[]).map(F).join('')}<p class="hi" id="err" role="alert"></p><div class="row wrap${o.stack?' stack':''}">${o.del?`<button data-act="fdel">${ic('trash')}${t('Delete')}</button>`:''}<span class="grow"></span>${(o.more||[]).map((m,i)=>`<button data-act="more" data-n="${i}">${esc(m.n)}</button>`).join('')}<button data-act="close">${o.cancel||t('Cancel')}</button>${o.save?`<button class="p" data-act="ok">${o.ok||t('Save')}</button>`:''}</div></div>`;
 $('dlg').className=o.wide?'wide':'';$('dlg').oninput=o.on?e=>o.on(e.target):null;closeMenu();if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0;Glass.soon();const i=$('dlg').querySelector('input:not([type=checkbox]),select');if(i){i.focus();if(i.type=='text')i.select()}else(!o.safe&&$('dlg').querySelector('.p')||$('dlg').querySelector('[data-act=close]')).focus()}
const val=()=>Object.fromEntries((form.fields||[]).map(f=>{const e=$('dlg').querySelector(`[data-k="${f.k}"]`);if(!e)return[f.k,null];return[f.k,f.type=='icon'?e.querySelector('[aria-pressed=true]')?.dataset.v:f.type=='checks'?[...e.querySelectorAll(':checked')].map(c=>c.value):e.value.trim()]}));

/* ---- context menu: items are {n,i,f,on,dis} or '-' ---- */
let mItems=[],mBack=null;
function menu(x,y,items){items=items.filter(Boolean);mItems=items;const m=$('menu');mBack=document.activeElement;
 m.innerHTML=items.map((it,i)=>it=='-'?'<hr>':`<button role="${it.on==null?'menuitem':'menuitemcheckbox'}" ${it.on==null?'':`aria-checked="${!!it.on}"`} data-act="mi" data-n="${i}" ${it.dis?'disabled':''}>${ic(it.on?'check':it.i||'app').replace('class="i"',`class="i${it.on||it.i?'':' none'}"`)}<span class="grow">${esc(it.n)}</span></button>`).join('');
 m.hidden=false;m.style.left=m.style.top='0px';const r=m.getBoundingClientRect();m.style.left=clamp(x,6,innerWidth-r.width-6)+'px';m.style.top=clamp(y,6,innerHeight-r.height-6)+'px';Glass.soon();m.querySelector('button:not(:disabled)')?.focus({preventScroll:true})}
function closeMenu(back){if($('menu').hidden)return false;$('menu').hidden=true;if(back)mBack?.focus?.();return true}

/* ---- what a shortcut key like 'win:tasks' or 'app:id' stands for ---- */
function info(key){const[k,id]=key.split(/:(.*)/s);
 if(key=='trash')return{key,n:t('Trash'),i:'trash',full:S.fs.some(f=>f.del)};
 if(k=='sys')return SYS[id]?{key,n:t(SYS[id].n),i:SYS[id].i,bad:id!='claude'&&!WinApp.on}:null;
 if(k=='pc')return{key,n:PC.name(key),i:PC.sign(key)=='folder'&&/\.[a-z0-9]{2,5}$/i.test(id)?guess(id,/\.(exe|lnk)$/i.test(id)?'app':/\.(jpe?g|png|gif|webp)$/i.test(id)?'image':'text'):PC.sign(key),x:{k:'pc'}};
 if(k=='win')return W[id]&&!W[id].hid?{key,n:t(W[id].n),i:W[id].i}:null;
 if(k=='app'){const x=find('apps',id);return x&&{key,n:x.n,i:x.i,bad:Launcher.plan(x)=='none',x}}
 if(k=='link'){const x=find('links',id);return x&&{key,n:x.n,i:linkSign(x),x}}
 if(k=='fs'){const x=find('fs',id);return x&&!x.del?{key,n:x.n,i:{dir:'folder',txt:'text',img:'image'}[x.k],x}:null}
 return null}
/* where the real icon of a shortcut is, if it is a program */
const from_=x=>{const[k,id]=x.key.split(/:(.*)/s);return k=='app'?(x.x||find('apps',id))?.x||'':k=='pc'&&/\.(exe|lnk)$/i.test(id)?'f:'+id:null};
const badText=x=>x.key=='sys:explorer'?t('File Explorer opens only from the Windows app.'):x.key.startsWith('sys:')?t('This opens only from the Windows app.'):Launcher.hostName?t('{n}: no program set',{n:x.n}):t('{n}: can’t be started from a browser',{n:x.n});
const find=(k,id)=>S[k].find(x=>x.id==id);
function openKey(key){const[k,id]=key.split(/:(.*)/s);closePanels();if(k=='cal')return calGo(id);if(/^(app|sys|win|link|trash)$/.test(k))useKey(key);
 if(key=='trash')openWin('files',{dir:'trash'});else if(k=='sys')id=='claude'?openClaude():id=='explorer'?openExplorer():openPart(id);else if(k=='pc')PC.open(id);else if(k=='win')openWin(id);else if(k=='app')run(find('apps',id));else if(k=='link')Launcher.web(find('links',id).u);else if(k=='fs')fopen(id)}

/* ================= windows ================= */
const els=new Map(),TS={};let active=null;
const ts=w=>TS[w.id]??={};               /* per-window state that needn't be saved */
const narrow=()=>innerWidth<700,side=()=>narrow()?'bottom':S.side,area=()=>[$('desk').clientWidth,$('desk').clientHeight];
const win=id=>S.wins.find(w=>w.id==id),winOf=e=>win(e.closest('[data-win]')?.dataset.win);
function rect(w){const[a,b]=area();if(narrow()||w.st=='max')return[0,0,a,b];const h=Math.round(a/2),v=Math.round(b/2);
 const z={l:[0,0,h,b],r:[h,0,a-h,b],tl:[0,0,h,v],tr:[h,0,a-h,v],bl:[0,v,h,b-v],br:[h,v,a-h,b-v]}[w.st];if(z)return z;
 const ww=Math.min(w.w,a),hh=Math.min(w.h,b);return[clamp(w.x,100-ww,a-100),clamp(w.y,0,b-44),ww,hh]}
function wtitle(w){if(w.app=='files')return w.a.dir=='trash'?t('Trash'):w.a.dir=='@loc'?t('Saved locations'):dirName(w.a.dir||'root');if(w.app=='text'||w.app=='image')return find('fs',w.a.id)?.n||t(W[w.app].n);return t(W[w.app].n)}
const TB=w=>`<header data-tb>${orb(W[w.app].i)}<span class="grow cut">${esc(wtitle(w))}</span><button class="ic" data-act="wmin" aria-label="${t('Minimize')}">${ic('min')}</button><button class="ic mx" data-act="wmax" aria-label="${w.st=='max'?t('Restore size'):t('Maximize')}">${ic(w.st=='max'?'unmax':'max')}</button><button class="ic cl" data-act="wclose" aria-label="${t('Close window')}">${ic('x')}</button></header>`;
/* put every open window where it belongs */
function place(w){const e=els.get(w.id);if(!e)return;const[x,y,a,b]=rect(w);Object.assign(e.style,{left:x+'px',top:y+'px',width:a+'px',height:b+'px',zIndex:w.z});e.hidden=w.min;e.classList.toggle('on',active==w.id);e.classList.toggle('full',narrow()||w.st!='n');Glass.soon(true)}
function drawWins(){for(const[id,e]of els)if(!win(id)){e.remove();els.delete(id);delete TS[id]}
 for(const w of S.wins){if(!els.has(w.id)){const e=document.createElement('section');e.className='win';e.dataset.win=w.id;e.tabIndex=-1;e.setAttribute('role','dialog');
   e.innerHTML='<div class="tb"></div><div class="body" data-body></div>'+['n','s','e','w','nw','ne','sw','se'].map(d=>`<i class="rz ${d}" data-rz="${d}"></i>`).join('');$('wins').append(e);els.set(w.id,e);drawBody(w)}
  place(w)}}
function drawTitle(w){const e=els.get(w.id);if(e){keep(e.querySelector('.tb'),TB(w));e.setAttribute('aria-label',wtitle(w))}}
function drawBody(w){const e=els.get(w.id);if(!e)return;drawTitle(w);keep(e.querySelector('.body'),V[w.app](w));if(w.app=='cal')calAfter(w);else if(w.app=='files'&&w.a.dir=='trash')Bin.after();else if(w.app=='files'&&PC.is(w.a.dir))PC.after(w);else if(w.app=='space')Space.after(w);else if(w.app=='time')Tmr.after(w);else if(w.app=='vol')Mixer.after(w)}
const top_=()=>S.wins.filter(w=>!w.min).sort((a,b)=>b.z-a.z)[0];
function focusWin(id,grab){const w=win(id);if(!w)return;Switch.touch('w:'+id);const z=Math.max(0,...S.wins.map(x=>x.z));w.min=false;if(w.z<z||!w.z)w.z=z+1;active=id;
 if(w.z>900){S.wins.sort((a,b)=>a.z-b.z).forEach((x,i)=>x.z=i+1)}
 S.wins.forEach(place);drawBar();saveSoon();if(grab&&!els.get(id).contains(document.activeElement))els.get(id).focus({preventScroll:true})}
function openWin(app,a={}){if(!W[app])return;onlyBg(false);closePanels();const plain_=!Object.keys(a).length;
 let w=W[app].one?S.wins.find(w=>w.app==app):app=='files'?S.wins.filter(w=>w.app=='files'&&(!a.dir||w.a.dir==a.dir)).sort((x,y)=>y.z-x.z)[0]:S.wins.find(w=>w.app==app&&w.a.id==a.id);
 if(w){Object.assign(w.a,a);if(Object.keys(a).length)drawBody(w)}
 else{const[aw,ah]=area(),g=S.geo[app],n=S.wins.length%6;let ww=Math.min(W[app].w,aw-24),hh=Math.min(W[app].h,ah-24);
  if(app=='files'&&plain_)a={dir:'pc:'};   /* the computer comes first, as in Windows */
  w={id:uid(),app,a,...(g||{w:Math.max(280,ww),h:Math.max(200,hh),x:Math.round(clamp((aw-ww)/2+n*26-40,8,aw-ww)),y:Math.round(clamp((ah-hh)/2+n*22-40,8,ah-hh)),st:'n'}),z:0,min:false};
  if(g){const taken=S.wins.filter(x=>x.app==app).length;w.x+=taken*28;w.y+=taken*28}
  S.wins.push(w);drawWins();anim(els.get(w.id),[{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],180)}
 focusWin(w.id,true);save();return w}
const anim=(e,k,ms)=>S.motion&&e?e.animate(k,{duration:ms,easing:'ease-out'}):null;
function closeWin(id){const w=win(id);if(!w)return;S.geo[w.app]={x:w.x,y:w.y,w:w.w,h:w.h,st:w.st};S.wins=S.wins.filter(x=>x!=w);if(active==id)active=null;drawWins();const n=!active&&top_();n?focusWin(n.id,true):drawBar();save()}
function minWin(id){const w=win(id);if(!w)return;w.min=true;if(active==id)active=null;place(w);const n=!active&&top_();n?focusWin(n.id,true):drawBar();save()}
function setSt(id,st){const w=win(id);if(!w)return;w.st=st;const e=els.get(id);anim(e,[{opacity:.7},{opacity:1}],150);drawTitle(w);focusWin(id);if(w.app=='cal')drawBody(w);save()}
const maxWin=id=>{const w=win(id);if(w)setSt(id,w.st=='max'?'n':'max')};
let hiddenAll=null;
function showDesk(){const o=S.wins.filter(w=>!w.min);if(o.length){hiddenAll=o.map(w=>w.id);o.forEach(w=>w.min=true);active=null}else if(hiddenAll){hiddenAll.forEach(i=>{const w=win(i);if(w)w.min=false});hiddenAll=null;active=top_()?.id||null}S.wins.forEach(place);drawBar();save()}
/* only the background: everything else is out of sight until a click or Escape */
let onlyT=0;const onlyOn=()=>!!$('only');
function onlyBg(on=!onlyOn()){if(on==onlyOn()||on&&(S.locked||$('dlg').open))return;closePanels();closeMenu();clearTimeout(onlyT);$('os').classList.toggle('only',on);$('os').inert=on;
 if(!on){$('only').remove();anim($('os'),[{opacity:0},{opacity:1}],220);return Glass.soon()}
 Yt.pause();                       /* YouTube allows no sound without its picture */
 const b=document.createElement('button'),show=()=>{b.classList.add('show');clearTimeout(onlyT);onlyT=setTimeout(()=>b.classList.remove('show'),2600)};b.id='only';b.dataset.act='onlybg';b.innerHTML=`<span>${t('Click or press Escape to go back')}</span>`;b.onpointermove=show;document.body.append(b);show();b.focus({preventScroll:true})}
function nextWin(){const l=S.wins.filter(w=>!w.min).sort((a,b)=>a.z-b.z);if(l.length>1)focusWin(l[0].id,true);else if(S.wins.length)focusWin((S.wins.find(w=>w.min)||S.wins[0]).id,true)}
/* where a dragged window would snap */
function snapAt(x,y){const r=$('desk').getBoundingClientRect(),l=x<=r.left+10,R=x>=r.right-10,T_=y<=r.top+8,c=90;
 if(l)return y<r.top+c?'tl':y>r.bottom-c?'bl':'l';if(R)return y<r.top+c?'tr':y>r.bottom-c?'br':'r';return T_?'max':''}
function winMenu(w){return[w.min||w.st!='n'?{n:w.min?t('Show'):t('Restore size'),i:'unmax',f:()=>w.min?focusWin(w.id,true):setSt(w.id,'n')}:null,{n:t('Minimize'),i:'min',dis:w.min,f:()=>minWin(w.id)},{n:t('Maximize'),i:'max',dis:w.st=='max',f:()=>setSt(w.id,'max')},'-',{n:t('Snap to the left half'),i:'left',f:()=>setSt(w.id,'l')},{n:t('Snap to the right half'),i:'right',f:()=>setSt(w.id,'r')},'-',{n:t('Close window'),i:'x',f:()=>closeWin(w.id)}]}

/* ================= desktop icons ================= */
const CELL={s:[84,84],m:[100,104],l:[126,130]};
const cell=()=>CELL[S.icon].map(v=>Math.round(v*Math.max(1,S.size)));
const deskKeys=()=>{const s=k=>k.startsWith('sys:');return[...S.desk.filter(k=>!s(k)),...S.fs.filter(f=>f.p=='desk'&&!f.del).map(f=>'fs:'+f.id),...S.desk.filter(s)].filter(k=>info(k))};
let GRID={};
/* cells under a widget stay empty while there is room elsewhere. An icon that had its place there moves aside, and S.pos still knows the place */
function layout(keys,all){const[cw,ch]=cell(),[a,b]=area(),cols=Math.max(1,Math.floor((a-8)/cw)),rows=Math.max(1,Math.floor((b-8)/ch)),used={},at={},away=new Set();
 let off_=all||narrow()?new Set():Widgets.cover;if(cols*rows-off_.size<keys.length)off_=new Set();
 for(const k of keys){const p=S.pos[k];if(p&&p.c<cols&&p.r<rows&&!used[p.c+','+p.r]){if(off_.has(p.c+','+p.r)){away.add(k);continue}used[p.c+','+p.r]=k;at[k]=p}}
 for(const k of away){const p=S.pos[k];let best=null,bd=1e9;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const d=(i-p.c)**2+(j-p.r)**2;if(d<bd&&!used[i+','+j]&&!off_.has(i+','+j)){bd=d;best={c:i,r:j}}}if(best){used[best.c+','+best.r]=k;at[k]=best}}
 let c=0,r=0;for(const k of keys)if(!at[k]){while((used[c+','+r]||off_.has(c+','+r))&&c<cols){if(++r>=rows){r=0;c++}}const p=c<cols?{c,r}:{c:cols-1,r:rows-1};used[p.c+','+p.r]??=k;at[k]=p}
 return GRID={cw,ch,cols,rows,used,at,away,off:off_}}
function drawDesk(again){const keys=deskKeys(),n=narrow(),back=n?Widgets.hold():null,g=layout(keys);
 const all=S.tasks.filter(x=>!x.done&&(x.p==2||x.d&&x.d<=T(3))).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9')||b.p-a.p);
 const wid=S.wid?`<div id="widget">${S.ckdate?`<p class="date">${long(T(),{weekday:'long',month:'long',day:'numeric'})}</p>`:''}<div class="bigclock" data-clock="big">${bigClock()}</div>${Widgets.line()}${S.cktask?`<section class="card"><h2>${t('Important')}</h2><div>${all.slice(0,5).map(x=>task(x)).join('')||none(t('Nothing urgent. Tasks that are high priority or due within three days show up here.'))}</div>${all.length>5?`<button data-act="open" data-v="win:tasks">${t('See {n} more',{n:all.length-5})}</button>`:''}</section>`:''}</div>`:'';
 $('icons').className='sz-'+S.icon+(n?' flow':'');
 keep($('icons'),wid+`<div class="grid">`+keys.map(k=>{const x=info(k),p=g.at[k];return`<button class="dico" data-ic="${esc(k)}" ${k=='trash'?'data-drop="trash"':x.x?.k=='dir'?`data-drop="${x.x.id}"`:''} style="${n?'':`left:${8+p.c*g.cw}px;top:${8+p.r*g.ch}px;`}width:${g.cw-8}px;height:${g.ch-8}px"${x.bad?` aria-description="${esc(badText(x))}"`:''}>${orb(x.i,x.bad?`<em>${ic('warn')}</em>`:x.full?'<em class="dot"></em>':'',x.n,from_(x))}<span class="lb">${esc(x.n)}</span></button>`}).join('')+'</div>');if(Widgets.draw()&&again!==true)return drawDesk(true);back?.();Glass.soon()}
/* put an icon on the cell nearest to a point, or swap to the closest free one */
function dropIcon(key,x,y){const r=$('icons').getBoundingClientRect(),g=GRID,c=clamp(Math.floor((x-r.left-8)/g.cw),0,g.cols-1),w=clamp(Math.floor((y-r.top-8)/g.ch),0,g.rows-1);moveIcon(key,c,w)}
function moveIcon(key,c,r){const g=layout(deskKeys());for(const k in g.at)if(!g.away.has(k))S.pos[k]={c:g.at[k].c,r:g.at[k].r};
 let best=null,bd=1e9;for(let i=0;i<g.cols;i++)for(let j=0;j<g.rows;j++){const u=g.used[i+','+j];if(u&&u!=key||g.off.has(i+','+j))continue;const d=(i-c)**2+(j-r)**2;if(d<bd){bd=d;best={c:i,r:j}}}
 if(best)S.pos[key]=best;save();drawDesk()}
function sortDesk(){const rank=k=>k=='trash'?1:{win:0,sys:0,app:2,link:3,pc:3,fs:4}[k.split(':')[0]];S.pos={};const l=deskKeys().sort((a,b)=>rank(a)-rank(b)||info(a).n.localeCompare(info(b).n,S.lang));const g=layout(l);for(const k in g.at)S.pos[k]={c:g.at[k].c,r:g.at[k].r};save();drawDesk()}
const onDesk=k=>S.desk.includes(k),toggleDesk=k=>{if(onDesk(k)){S.desk=S.desk.filter(x=>x!=k);delete S.pos[k]}else S.desk.push(k);save();refresh()};
function deskMenu(x,y){const sz=(v,n)=>({n:t(n),on:S.icon==v,f:()=>set('icon',v)});
 return[{n:t('New folder'),i:'folder',f:()=>newItem('dir','desk',x,y)},{n:t('New text file'),i:'text',f:()=>newItem('txt','desk',x,y)},{n:t('Paste'),i:'copy',dis:!CB,f:()=>paste('desk')},'-',sz('s','Small icons'),sz('m','Medium icons'),sz('l','Large icons'),'-',{n:t('Arrange icons'),i:'grid',dis:narrow(),f:sortDesk},{n:t('Clock and important tasks'),on:S.wid,f:()=>set('wid',!S.wid)},{n:t('Only the background'),i:'image',f:()=>onlyBg(true)},{n:t('Widgets'),i:'widget',f:()=>openWin('settings',{cat:'wid'})},{n:t('Clock settings'),i:'clock',f:()=>openWin('settings',{cat:'clock'})},{n:t('Add app'),i:'plus',f:()=>editTile('apps')},{n:t('Saved looks'),i:'save',f:()=>Looks.list(x,y)},{n:t('Change background'),i:'image',f:()=>openWin('settings',{cat:'look'})},{n:t('Settings'),i:'tune',f:()=>openWin('settings')}]}
/* the folders of Windows, for the File Explorer shortcut */
const sysMenu=key=>key=='sys:explorer'?['-',...PLACES.map(([p,n,i])=>({n:t(n),i,f:()=>openExplorer(p)}))]:[];
function iconMenu(key){const x=info(key),k=key.split(':')[0];
 return[{n:t('Open'),i:'app',f:()=>openKey(key)},...(k=='app'?appMenu(x.x,true):k=='fs'?fileMenu([x.x.id],null).slice(1):k=='sys'?sysMenu(key):k=='trash'?binMenu():[]),k!='app'&&k!='fs'?'-':null,k!='fs'&&k!='app'?{n:t('Remove from desktop'),i:'x',f:()=>toggleDesk(key)}:null]}

/* ================= taskbar ================= */
const locale=()=>S.lang=='hu'?'hu-HU':'en-US';
const long=(d,o={weekday:'short',month:'short',day:'numeric'})=>new Date(d+'T12:00').toLocaleDateString(locale(),o);
const ampm=h=>S.lang=='hu'?(h<12?'de.':'du.'):h<12?'AM':'PM';
function clock(d=new Date()){const h=d.getHours(),m=String(d.getMinutes()).padStart(2,'0');return S.h12?(S.lang=='hu'?`${ampm(h)} ${h%12||12}:${m}`:`${h%12||12}:${m} ${ampm(h)}`):`${String(h).padStart(2,'0')}:${m}`}
function bigClock(){const d=new Date(),h=d.getHours(),s=S.cksec?`<small class="sec">${String(d.getSeconds()).padStart(2,'0')}</small>`:'',m=String(d.getMinutes()).padStart(2,'0')+s;if(S.ckl=='stack'||S.ckl=='auto'&&S.style=='mist')return`<span>${String(S.h12?h%12||12:h).padStart(2,'0')}</span><i>:</i><span>${m}${S.h12?`<small>${ampm(h)}</small>`:''}</span>`;return S.h12?`${h%12||12}:${m}<small>${ampm(h)}</small>`:`${String(h).padStart(2,'0')}:${m}`}
function drawBar(){const n=S.log.filter(x=>!x.read).length,o=$('os');o.dataset.side=side();o.classList.toggle('hide',S.hide);$('bar').setAttribute('aria-label',t('Taskbar'));
 keep($('bar'),`<button class="ic go" data-act="start" aria-label="${t('Start menu')}" aria-expanded="${!$('start').hidden}">${ic('start')}</button>${S.clbar?`<button class="ic cla" data-act="claude" aria-label="${t('Open Claude')}">${ic('ask')}</button>`:''}<button class="srch" data-act="find" aria-label="${t('Search')}">${ic('search')}<span>${t('Search')}</span></button><div class="open" data-scroll>${S.wins.map(w=>`<button data-act="task" data-v="${w.id}" class="${w.min?'min':''}" aria-pressed="${active==w.id}" aria-label="${esc(wtitle(w))}">${orb(W[w.app].i)}<span class="cut">${esc(wtitle(w))}</span></button>`).join('')}</div><div class="open run" data-scroll>${Running.html()}</div><button class="ic mus" data-act="spot" aria-label="${t('Music panel')}" aria-pressed="${!$('sp').hidden}">${ic('music')}</button><button class="ic obg" data-act="onlybg" aria-label="${t('Only the background')}">${ic('image')}</button>${Tmr.bar()}${Upd.bar()}<button class="ic bell" data-act="center" aria-label="${t('Notifications')}${n?', '+n:''}" aria-expanded="${!$('center').hidden}">${ic('bell')}${n?`<b>${n}</b>`:''}</button><button class="clk" data-act="open" data-v="win:cal" aria-description="${long(T(),{weekday:'long',year:'numeric',month:'long',day:'numeric'})}" aria-label="${t('Calendar')}"><b data-clock="bar">${clock()}</b><span>${long(T(),{month:'short',day:'numeric'})}</span></button><button class="sd" data-act="showdesk" aria-label="${t('Show desktop')}"></button>`);$('bar').querySelector('.open [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});Glass.soon()}

/* ================= Start menu and search ================= */
let hits=[],hi=0,startQ='';
const tile=(key,cls='')=>{const x=info(key);if(!x)return'';const inn=`${orb(x.i,x.bad?`<em>${ic('warn')}</em>`:'',x.n,from_(x))}<span class="cut">${esc(x.n)}</span>`,ti=x.bad?` aria-description="${esc(badText(x))}"`:'';
 return key.startsWith('link:')?`<a class="b tile ${cls}" data-key="${key}" href="${esc(x.x.u)}" target="_blank" rel="noopener noreferrer"${ti}>${inn}</a>`:`<button class="tile ${cls}" data-key="${key}" data-act="open" data-v="${key}"${ti}>${inn}</button>`};
function closePanels(){if($('start').hidden&&$('center').hidden)return false;$('start').hidden=$('center').hidden=true;$('os').classList.remove('peek');drawBar();return true}
function openStart(q=''){onlyBg(false);const was=!$('start').hidden;closePanels();closeMenu();if(was)return;startQ=q;$('start').hidden=false;$('os').classList.add('peek');$('start').setAttribute('aria-label',t('Start menu'));
 $('start').innerHTML=`<input data-sq role="combobox" aria-expanded="true" aria-controls="sres" placeholder="${t('Search programs, files, events, settings')}" aria-label="${t('Search')}" autocomplete="off"><div id="sres" data-scroll></div><footer><button data-act="wgset">${ic('widget')}<span>${t('Widgets')}</span></button><span class="grow"></span><button data-act="open" data-v="win:settings">${ic('tune')}<span>${t('Settings')}</span></button><button data-act="lock">${ic('lock')}<span>${t('Lock')}</span></button><button data-act="power" aria-haspopup="menu">${ic('power')}<span>${t('Power')}</span></button></footer>${WinApp.on?`<footer class="fs">${WinApp.bare?`<button data-act="aside">${ic('min')}<span>${t('Minimize')}</span></button><span class="grow"></span><button class="out" data-act="full">${ic('unmax')}<span>${t('Leave full screen')}</span></button>`:`<button data-act="full">${ic('max')}<span>${t('Full screen')}</span></button>`}</footer>`:''}`;
 drawStart();drawBar();Progs.read();$('start').querySelector('input').focus();anim($('start'),[{opacity:0,transform:side()=='top'?'translateY(-10px)':'translateY(10px)'},{opacity:1,transform:'none'}],160);Glass.soon()}
/* quiet: something changed by itself, so the list keeps its place and the chosen result stays chosen */
function drawStart(quiet){const b=$('sres');if($('start').hidden||!b)return;const q=startQ.trim(),i=$('start').querySelector('input');
 if(q){const was=quiet===true&&hits[hi],top=b.scrollTop;hits=results(q);if(was){const n=hits.findIndex(h=>h.n==was.n&&h.k==was.k);if(n>=0)hi=n}hi=clamp(hi,0,hits.length-1);b.setAttribute('role','listbox');b.innerHTML=hits.map((h,n)=>`<div class="hit" role="option" id="o${n}" data-act="hit" data-n="${n}" aria-selected="${n==hi}">${h.orb?orb(h.i,'',h.n,h.p?h.p.x||'':from_({key:h.key||''})):ic(h.i)}<span class="grow cut">${esc(h.n)}${h.s?`<span class="mute small"> ${esc(h.s)}</span>`:''}</span><span class="mute small">${t(h.k)}</span></div>`).join('')||none(t('Nothing matches. Try fewer letters.'));b.innerHTML+=progLine();i.setAttribute('aria-activedescendant',hits.length?'o'+hi:'');if(quiet===true)b.scrollTop=top;else $('o'+hi)?.scrollIntoView({block:'nearest'});return}
 hits=[];b.removeAttribute('role');i.removeAttribute('aria-activedescendant');const g=(n,l,e)=>`<section><h2>${t(n)}</h2>${l.length?`<div class="tiles">${l.map(k=>tile(k)).join('')}</div>`:none(t(e))}</section>`;
 b.innerHTML=`<div class="quick"><button data-act="claude" data-key="sys:claude">${orb('ask')}<span class="cut">${t('Open Claude')}</span></button><button data-act="open" data-v="sys:explorer" data-key="sys:explorer"${WinApp.on?'':` aria-description="${esc(badText({key:'sys:explorer'}))}"`}>${orb('drive',WinApp.on?'':`<em>${ic('warn')}</em>`)}<span class="cut">${t('File Explorer')}</span></button></div>`+g('Built in',[...Object.keys(W).filter(k=>!W[k].hid).map(k=>'win:'+k),'trash'],'')+g('Programs',S.apps.map(x=>'app:'+x.id),'No apps yet. Add the ones you use most.')+g('Websites',S.links.map(x=>'link:'+x.id),'No websites yet. Add your first one.')}


/* ================= notification panel ================= */
function openCenter(){onlyBg(false);const was=!$('center').hidden;closePanels();closeMenu();if(was)return;$('center').hidden=false;$('os').classList.add('peek');S.log.forEach(x=>x.read=true);save();drawCenter();drawBar();$('center').querySelector('button')?.focus()}
function drawCenter(){if($('center').hidden)return;$('center').setAttribute('aria-label',t('Notifications'));keep($('center'),`<div class="head"><h1>${t('Notifications')}</h1><button data-act="clearlog" ${S.log.length?'':'disabled'}>${t('Clear all')}</button></div><div data-scroll class="grow list">${S.log.map(x=>`<div class="note"><button data-act="logopen" data-v="${x.id}" class="grow"><span>${esc(t(x.k,x.p))}</span><span class="mute small">${new Date(x.at).toLocaleDateString(locale(),{month:'short',day:'numeric'})}, ${clock(new Date(x.at))}</span></button>${btn('logdel','x',t('Delete'),`data-v="${x.id}"`)}</div>`).join('')||none(S.ntOn?t('No notifications. Due tasks show up here.'):t('Notifications are turned off in Settings.'))}</div><label class="row sw"><span class="grow">${t('Do not disturb')}</span><input type="checkbox" role="switch" data-set="dnd" ${S.dnd?'checked':''}></label>`);Glass.soon()}

/* ================= lock screen ================= */
let lastUse=Date.now(),tries=0,waitEnd=0;
const hash=async(p,salt=[...crypto.getRandomValues(new Uint8Array(4))].map(b=>b.toString(16).padStart(2,'0')).join(''))=>salt+':'+[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+p)))].map(b=>b.toString(16).padStart(2,'0')).join('');
function lock(){onlyBg(false);if($('dlg').open)$('dlg').close();closePanels();closeMenu();S.locked=true;Yt.pause();save();drawLock();$('os').inert=true;$('toasts').hidden=true;anim($('lock'),[{opacity:0},{opacity:1}],250)}
function drawLock(){const l=$('lock');l.hidden=false;l.setAttribute('role','dialog');l.setAttribute('aria-label',t('Lock screen'));l.innerHTML=`<div class="ltop"><p class="date">${long(T(),{weekday:'long',month:'long',day:'numeric'})}</p><div class="bigclock" data-clock="big">${bigClock()}</div></div><div class="lbot">${S.pin?`<form id="pinf"><input id="pincode" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="${t('PIN code')}" aria-label="${t('PIN code')}"><button class="p">${t('Unlock')}</button></form><p id="perr" class="hi" role="alert"></p><button data-act="forgot">${t('Forgot PIN')}</button>`:`<button class="ul" data-act="unlock">${ic('lock')}${t('Unlock')}</button>`}</div>`;l.querySelector('input,button').focus();Glass.soon()}
function unlock(){S.locked=false;tries=0;waitEnd=0;lastUse=Date.now();save();const l=$('lock'),end=()=>{if(S.locked)return;l.hidden=true;l.innerHTML=''};$('os').inert=false;$('toasts').hidden=false;if(anim(l,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-30px)'}],220))setTimeout(end,210);else end()}
async function tryPin(){const i=$('pincode'),v=i.value;if(!v||waitEnd)return;if(await hash(v,S.pin.split(':')[0])==S.pin)return unlock();tries++;i.value='';i.focus();$('perr').textContent=t('Wrong PIN. Try again.')}
function forgot(){if(waitEnd)return;waitEnd=Date.now()+30000}
function pinTick(){if(!waitEnd||!$('perr'))return;const s=Math.ceil((waitEnd-Date.now())/1000);if(s>0){$('perr').textContent=t('The PIN is removed in {n} seconds.',{n:s});return}S.pin='';unlock();refresh();say(t('PIN removed. You can set a new one in Settings.'))}

function refresh(){Music.sync();Music.draw();drawBar();drawDesk();S.wins.forEach(drawBody);drawWins();drawStart();drawCenter()}
