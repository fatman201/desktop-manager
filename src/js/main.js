'use strict';
/* What clicks, drags and keys do, and how the page starts. */
const upd=()=>{save();refresh()},ido=e=>e.closest('[data-id]')?.dataset.id;
const calWin=()=>{const w=S.wins.find(w=>w.app=='cal');if(w)drawBody(w)};
const A={...CalActs,...PC.acts,...Bin.acts,...Space.acts,...Looks.acts,...Tmr.acts,...Clip.acts,...Mixer.acts,...Game.acts,...Use.acts,...Music.acts,...Yt.acts,...Widgets.acts,...Upd.acts,power(e){const r=e.getBoundingClientRect();menu(r.right-230,r.top-(WinApp.on?230:275),powerMenu())},progs:()=>Progs.read(true),
 open:e=>openKey(e.dataset.v),start:()=>openStart(),find:()=>openStart(),center:()=>openCenter(),showdesk:()=>{closePanels();showDesk()},onlybg:()=>onlyBg(),lock:()=>lock(),unlock:()=>unlock(),forgot,hit:e=>hit(+e.dataset.n),
 task(e){const w=win(e.dataset.v);closePanels();if(w)w.min||active!=w.id?focusWin(w.id,true):minWin(w.id)},
 ext(e){const r=e.getBoundingClientRect();closePanels();Running.press(e.dataset.v,r)},runretry:()=>Running.retry(),runinfo:()=>copyInfo(Running.info()),
 mi(e){const it=mItems[+e.dataset.n];closeMenu(true);it?.f?.()},
 belltry(){Bell.trial()},clearlog(){S.log=[];Bell.clear();save();drawCenter();drawBar()},logdel(e){if(Bell.del(e.dataset.v))return;S.log=S.log.filter(x=>x.id!=e.dataset.v);save();drawCenter()},logopen(e){if(Bell.open(e.dataset.v))return;const x=find('log',e.dataset.v);if(x?.go)openKey(x.go)},
 wmin:e=>minWin(winOf(e).id),wmax:e=>maxWin(winOf(e).id),wclose:e=>closeWin(winOf(e).id),
 /* tasks, calendar, notes */
 addtask(e){const b=e.closest('[data-enter]'),q=n=>b.querySelector(`[data-q="${n}"]`),v=q('t').value.trim();if(!v)return q('t').focus();S.tasks.push({id:uid(),t:v,d:e.dataset.d||q('d')?.value||'',p:+q('p').value,done:false});b.querySelectorAll('[data-dr]').forEach(i=>draft(i.dataset.dr,''));q('t').value='';q('t').focus();upd()},
 tick(e){const x=find('tasks',ido(e));x.done=!x.done;upd()},etask:e=>etask(find('tasks',ido(e))),dtask(e){const x=find('tasks',ido(e));del('tasks',x.id,x.t)},
 day(e,m){sel=e.dataset.d;calWin();if(m.detail==2)evForm(null)},turn(e){const n=+e.dataset.n;if(!n){sel=T();if(S.calv!='m'){off=0;return calWin()}}turn(n||-off)},
 addnote(e){const n={id:uid(),title:'',body:'',pin:false,at:Date.now()};S.notes.push(n);S.cur=n.id;upd();els.get(S.wins.find(w=>w.app=='notes').id).querySelector('[data-note=title]').focus()},note(e){S.cur=e.dataset.id;saveSoon();drawBody(winOf(e))},pin(){const n=find('notes',S.cur);n.pin=!n.pin;upd()},dnote(){const n=find('notes',S.cur);del('notes',n.id,noteName(n))},
 /* apps, websites, workspaces */
 arr(e){const w=winOf(e),s=ts(w);s.arr=!s.arr;drawBody(w)},etile:e=>editTile(e.dataset.k,find(e.dataset.k,ido(e))),dapp(e){const x=find('apps',ido(e));del('apps',x.id,x.n)},
 ews(e){const x=find('ws',ido(e));ask({title:x?t('Edit workspace'):t('New workspace'),fields:[{k:'n',label:t('Name'),v:x?.n||''},{k:'items',type:'checks',label:t('What is in it'),v:x?.items||[],opts:[...S.apps.map(a=>[a.id,a.n,t('App')]),...S.links.map(a=>[a.id,a.n,t('Website')])]}],save:v=>{if(!v.n)return t('Give it a name.');x?Object.assign(x,v):S.ws.push({id:uid(),...v})},del:x&&(()=>del('ws',x.id,x.n))})},
 ckey:e=>ckey(e.dataset.v),chist(e){CA.e=String(CA.h[+e.dataset.n].r);CA.fresh=true;csave();drawCalc()},
 /* files */
 efile:e=>editLoc(find('files',ido(e))),dfile(e){const x=find('files',ido(e));del('files',x.id,x.n)},copy:e=>copy(find('files',ido(e)).path),
 fgo:e=>{const w=winOf(e);if((w.a.dir||'root')!=e.dataset.v)goDir(w,e.dataset.v)},fback(e){const w=winOf(e),h=ts(w).h;let d;while(h.length){d=h.pop();if(d=='trash'||d=='@loc'||PC.is(d)||isDir(d))break}if(d){ts(w).f.push(w.a.dir||'root');goDir(w,d,true)}},fup(e){const w=winOf(e);goDir(w,parentOf(w.a.dir)||'root')},fview(){S.fview=S.fview=='grid'?'list':'grid';upd()},
 fnew:e=>newItem(e.dataset.v,winOf(e).a.dir||'root'),fadd:e=>pickFiles(winOf(e).a.dir||'root'),fpaste:e=>paste(winOf(e).a.dir||'root'),
 fdo(e){const w=winOf(e),s=[...ts(w).sel];({open:()=>fopen(s[0],w),ren:()=>rename(s[0]),cut:()=>clip('cut',s),copy:()=>clip('copy',s),del:()=>trash(s),back:()=>untrash(s),kill:()=>purgeAsk(s),empty:emptyTrash})[e.dataset.v]()},
 tren:e=>rename(e.dataset.v),tdown:e=>download(find('fs',e.dataset.v)),setbg:e=>picture(blob(e.dataset.v)),
 /* the Windows app (js/windows-app.js) */
 full:()=>{closePanels();fullKey()},aside:()=>{closePanels();WinApp.aside(true)},fullask:()=>WinApp.askFull(),claude:()=>openClaude(),
 winst:()=>WinApp.setup().then(r=>r=='failed'&&say(t('The app could not be installed.'))),wopen:()=>WinApp.setup(true),wallow:()=>WinApp.allow(),wman:()=>WinApp.manage(),wlist:()=>pickInstalled(),lopen(e){const f=find('files',ido(e));WinApp.openPlace(f.path).catch(x=>say(x.code=='missing'?t('Nothing is at this location: {p}',{p:f.path}):t('Windows could not open this location.')))}, /* settings */
 cat(e){const w=winOf(e);w.a.cat=e.dataset.v;ts(w).q='';RK='';drawBody(w);els.get(w.id).querySelector('.smain').scrollTop=0;saveSoon()},seg(e){const k=e.dataset.k,v=k=='h12'?e.dataset.v=='true':OPT[k].find(x=>String(x)==e.dataset.v);set(k,v)},
 ilook:e=>set('ilook',e.dataset.v),glass0:()=>set('glass',50),glassfull:()=>Glass.retry(),
 setacc:e=>set('acc',e.dataset.v),wall(e){Looks.stop();S.usePic=false;set('wall',e.dataset.v)},
 /* Horizon is made for a dock on the left; the other styles for one at the bottom */
 thadd:()=>pickOne('.json,application/json',Pics.add),
 style(e){const v=e.dataset.v,was=S.style;if(WALLS[v].pic)Pics.wear(v);else S.style=S.wall=v;if(v=='dunes'&&S.side=='bottom')S.side='left';else if(was=='dunes'&&v!='dunes'&&S.side=='left')S.side='bottom';set('style',v)},usepic(){Looks.stop();set('usePic',true)},pickbg:()=>pickOne('image/*',picture),nopic(){const p=pic,w=S.usePic;pic='';put('dm-pic',null);set('usePic',false);say(t('Picture removed'),()=>{pic=p;put('dm-pic',p);set('usePic',w)})},
 rec(e){RK=RK==e.dataset.v?'':e.dataset.v;refresh()},keysreset(){RK='';set('keys',{...KEYS})},setpin:setPin,nopin(){S.pin='';upd();say(t('PIN removed. You can set a new one in Settings.'))},
 export:exportAll,pickimp:()=>pickOne('.json,application/json',importFile),
 rset(){const w=JSON.stringify(Object.fromEntries([...Object.keys(DEF()),'wtm','wwx','wgz','wgt'].map(k=>[k,S[k]])));Object.assign(S,DEF(),{wtm:{...WTM},wwx:{...WWX},wgz:{},wgt:{}});paint();upd();say(t('Settings are back to default'),()=>{Object.assign(S,parse(w));paint();upd()})},
 rlay(){const x=snap();S.pos={};S.scr={};S.wgp={};S.wgs=false;S.wins=[];S.geo={};S.desk=norm({...S,desk:null}).desk;active=null;upd();say(t('The desktop is back in order'),()=>{restore(x);redo()})},
 rall(){ask({title:t('Delete everything?'),note:t('All tasks, notes, files, apps and settings are removed from this browser. Export a backup first if you may need them.'),ok:t('Delete everything'),save:()=>{const x=snap(),old=['dm','dm-v1','dm3-damaged','dm-ok','dm-clip','dm-scr','dm-bell'].map(k=>[k,get(k)]);old.forEach(([k])=>put(k,null));Watch.reread();Bell.reread();Progs.forget();Music.forget();put('dm-spid',null);Object.keys(DR).forEach(k=>draft(k,''));CA.e='';CA.h=[];S.fs.forEach(f=>dropBlob(f.id));pic='';put('dm-pic',null);const lang=S.lang;S=norm({v:2,lang});S.lang=lang;save();redo();say(t('Everything was deleted'),()=>{old.forEach(([k,v])=>v!=null&&put(k,v));Watch.reread();Bell.reread();restore(x);redo()});return null}})},
 /* dialog */
 close:()=>$('dlg').close(),fdel(){const f=form.del;$('dlg').close();f()},more:e=>{const m=form.more[+e.dataset.n];$('dlg').close();m.f()},pick(e){e.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b==e))},
 ok(){const f=form,r=f.save(val());if(typeof r=='string'){$('err').textContent=r;return}$('dlg').close();if(r!==null)upd();f.after?.()}};

/* ---- clicks ---- */
let skip=false,touch=false,first='';
function release(){if(!down)return;setTimeout(()=>{down=false;flush_();if(redraw&&!$('dlg').open)otherCopy()})}
window.addEventListener('blur',release);
/* The second click of a double click must not undo the first one: it often lands on something that has just
   opened there. It counts only on the same thing, and never on what opens or toggles with one click. */
const what=g=>{const w=g.closest?.('[data-win]')?.dataset.win||'',f=g.closest?.('[data-fs]'),i=g.closest?.('[data-ic]'),b=g.closest?.('[data-act]'),c=g.closest?.('[data-pc]');return c?'pc:'+c.dataset.pc:f?'fs:'+f.dataset.fs:i?'ic:'+i.dataset.ic:b?['act',b.dataset.act,b.dataset.v,b.dataset.d,b.dataset.n,w].join(':'):g.closest?.('[data-tb]')?'tb:'+w:''};
const ONCE=/^act:(open|task|ext|hit|start|find|center|showdesk|claude|full|aside|power|lopen|mi):/;
document.addEventListener('click',e=>{if(skip){e.preventDefault();e.stopPropagation();return}const g=e.target;
 {const n=what(g);if(e.detail<2)first=n;else if(first&&(n!=first||!touch&&(ONCE.test(n)||n.startsWith('ic:')&&!S.dbl))){e.preventDefault();e.stopPropagation();return}}
 if(g==$('dlg'))return g.close();if(!g.closest)return;
 const c=g.closest('[data-pc]');if(c)return PC.click(c,e,touch);
 const f=g.closest('[data-fs]');if(f){const w=winOf(f),s=ts(w),id=f.dataset.fs;if(e.detail==0||touch||e.detail==2&&!e.ctrlKey&&!e.metaKey)return fopen(id,w);
  if(e.ctrlKey||e.metaKey)s.sel.has(id)?s.sel.delete(id):s.sel.add(id);else if(e.shiftKey&&s.last){const l=shown(w).map(x=>x.id),[a,b]=[l.indexOf(s.last),l.indexOf(id)].sort((x,y)=>x-y);s.sel=new Set(l.slice(Math.max(a,0),b+1))}else s.sel=new Set([id]);if(!e.shiftKey)s.last=id;return markSel(w)}
 const i=g.closest('[data-ic]');if(i){if(!S.dbl||touch||e.detail==0||e.detail==2)openKey(i.dataset.ic);return}
 const b=g.closest('[data-act]');if(b){if(b.dataset.act!='mi')closeMenu();if(!b.disabled)A[b.dataset.act]?.(b,e);return}
 if(g.closest('a.tile'))return closePanels();
 const p=g.closest('[data-pane]');if(p){const w=winOf(p);if(ts(w).sel?.size){ts(w).sel=new Set();markSel(w)}}},true);
document.addEventListener('dblclick',e=>{const h=e.target.closest?.('[data-tb]');if(h&&!e.target.closest('button')&&!narrow()&&first=='tb:'+winOf(h).id)maxWin(winOf(h).id)});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id=='pinf')tryPin()});

/* ---- right click, long press, menu key ---- */
function ctx(g,x,y){const q=s=>g.closest?.(s);let e;
 if(e=q('[data-ic]'))return iconMenu(e.dataset.ic);
 if(e=q('[data-pc]'))return PC.itemMenu(e);
 if(e=q('[data-lk]'))return Looks.menuOf(e.dataset.lk);
 if(e=q('[data-clp]'))return Clip.menuOf(e.dataset.clp);if(e=q('[data-alm]'))return Tmr.menuOf(e.dataset.alm);
 if(e=q('[data-sz]'))return Space.menuOf(e.dataset.sz);
 if(e=q('[data-fs]')){const w=winOf(e),s=ts(w);if(!s.sel.has(e.dataset.fs)){s.sel=new Set([e.dataset.fs]);markSel(w)}return fileMenu([...s.sel],w)}
 if((e=q('[data-tb]'))&&!narrow())return winMenu(winOf(e));
 if(e=q('#bar [data-act=ext]'))return Running.items(e.dataset.v);
 if((e=q('#bar [data-act=task]')))return winMenu(win(e.dataset.v));
 if(e=q('.hit'))return hitMenu(hits[+e.dataset.n]);if(e=q('[data-ev]'))return evMenu(e.dataset.ev);if(e=q('.day,.wkc,.wkh [data-d]')){const d=e.dataset.d;return[{n:t('New event'),i:'plus',f:()=>evForm(null,{d})}]}
 if(e=q('[data-key]'))return keyMenu(e.dataset.key);
 if(q('#bar .cla'))return[{n:t('Open Claude'),i:'ask',f:()=>openClaude()},{n:t('Hide from the taskbar'),i:'x',f:()=>{set('clbar',false);say(t('You can bring it back in Settings, under Desktop and taskbar.'),()=>set('clbar',true))}}];
 if(q('input,textarea'))return null;if(e=q('.yr'))return Yt.menuOf(e);if(e=q('.srw'))return Music.songMenu(e.firstElementChild);if(q('#sp'))return Music.panelMenu(x,y);if(e=q('[data-pane]'))return paneMenu(winOf(e));
 if(e=q('[data-wg]'))return Widgets.menuOf(e.dataset.wg);
 if(q('#only'))return[{n:t('Back to the desktop'),i:'desk',f:()=>onlyBg(false)}];
 if(q('#bar'))return[{n:t('Show desktop'),i:'desk',f:showDesk},{n:t('Only the background'),i:'image',f:()=>onlyBg(true)},{n:t('Taskbar settings'),i:'tune',f:()=>openWin('settings',{cat:'desk'})}];
 if(q('#icons'))return deskMenu(x,y);return null}
document.addEventListener('contextmenu',e=>{if($('dlg').open||S.locked)return;let{clientX:x,clientY:y}=e;if(!x&&!y&&e.target.getBoundingClientRect){const r=e.target.getBoundingClientRect();x=r.left+20;y=r.top+20}const m=ctx(e.target,x,y);if(m){e.preventDefault();drop(false);menu(x,y,m)}});

/* ---- dragging: windows, window edges, icons and files, list rows ---- */
let D=null,press=0,swipe=null,tapAt={t:0,x:0,y:0};
document.addEventListener('pointerdown',e=>{const g=e.target;if(!g.closest)return;down=true;downAt=Date.now();if(RK&&!g.closest('[data-act=rec]')){RK='';calm(refresh)}touch=e.pointerType=='touch';{const n=Date.now();if(n-tapAt.t>500||Math.hypot(e.clientX-tapAt.x,e.clientY-tapAt.y)>8)lastUse=n;tapAt={t:n,x:e.clientX,y:e.clientY}}   /* a double click is one use */

 if(!g.closest('#menu'))closeMenu();if(!g.closest('.panel,#bar,#toasts,#menu,dialog'))closePanels();
 const we=g.closest('.win');if(we){if(active!=we.dataset.win)focusWin(we.dataset.win)}else if(g.closest('#icons,#wgs')&&active){active=null;S.wins.forEach(place);drawBar()}
 if(e.button)return;clearTimeout(press);if(touch&&g.closest('[data-ic],[data-fs],[data-pc],[data-sz],[data-clp],[data-alm],#icons,#wgs,[data-pane],[data-key],.hit')&&!g.closest('.card:not(.wg,[data-wg]),textarea')){const{clientX:x,clientY:y}=e;press=setTimeout(()=>{const m=ctx(g,x,y);if(m){drop(false);skip=true;menu(x,y,m);setTimeout(()=>skip=false,700)}},550)}
 const o={x:e.clientX,y:e.clientY,on:false},rz=g.closest('[data-rz]'),tb=g.closest('[data-tb]');let i;
 if(rz&&!narrow()){const w=winOf(rz),[x,y,a,b]=rect(w);D={...o,k:'rz',d:rz.dataset.rz,w,r:[x,y,a,b]}}
 else if(tb&&!g.closest('button')&&!narrow()){const w=winOf(tb);D={...o,k:'win',w,r:rect(w),was:{x:w.x,y:w.y}}}
 else if((i=g.closest('[data-ic]'))&&!narrow())D={...o,k:'ico',e:i,key:i.dataset.ic};
 else if((i=g.closest('[data-fs]'))&&!touch){const s=ts(winOf(i)).sel;D={...o,k:'ico',e:i,key:'fs:'+i.dataset.fs,ids:s?.has(i.dataset.fs)?[...s]:[i.dataset.fs]}}
 else if((i=g.closest('[data-pc]'))&&!touch){const s=ts(winOf(i)).sel;D={...o,k:'ico',e:i,key:'pc:'+i.dataset.pc,pc:s?.has(i.dataset.pc)?[...s]:[i.dataset.pc]}}
 else if((i=g.closest('#start .hit,#start [data-key]'))&&!touch&&!narrow()){const h=i.dataset.n!=null?hits[+i.dataset.n]:{key:i.dataset.key};if(h&&(h.p||h.key&&!h.line&&info(h.key)))D={...o,k:'ico',e:i,key:h.key||'x:',out:h}}
 else if((i=g.closest('.view [data-ev]'))&&!(touch&&narrow()))D={...o,k:'ev',e:i,key:i.dataset.ev,rs:!!g.closest('.evr')};
 else if((i=g.closest('[data-wg]'))&&!narrow()&&!S.wglock&&!g.closest('textarea'))D={...o,k:'wdg',e:i};
 else if(i=g.closest('[data-grip]')){const it=i.closest('[data-id]');D={...o,k:'row',it,box:it.parentNode}}
 swipe=g.closest('.view')&&D?.k!='ev'?e.clientX:null},true);
document.addEventListener('pointermove',e=>{if(down&&!e.buttons&&e.pointerType=='mouse')release();else if(down)downAt=Date.now();if(!D){if(press&&swipe!==null)clearTimeout(press);return}const dx=e.clientX-D.x,dy=e.clientY-D.y;
 if(!D.on){if(Math.hypot(dx,dy)<6)return;D.on=true;clearTimeout(press);document.body.classList.add('drag-'+D.k);if(/^(win|rz|wdg)$/.test(D.k))Glass.watch();if(D.k=='wdg')D.w=Widgets.lift(D.e.dataset.wg);getSelection()?.removeAllRanges();
  if(D.k=='win'&&D.w.st!='n'){const[x,,a]=D.r,f=(D.x-x)/a,p=$('desk').getBoundingClientRect();D.w.st='n';const nw=Math.min(D.w.w,p.width);D.r=[D.x-p.left-nw*f,D.r[1],nw,D.w.h];drawTitle(D.w)}
  if(D.k=='rz'){const w=D.w;[w.x,w.y,w.w,w.h]=D.r;w.st='n';drawTitle(w)}
  if(D.out)D.g=outGhost(D.out,D.x,D.y);else if(D.k=='ico'){const r=D.e.getBoundingClientRect(),c=D.e.cloneNode(true);c.id='ghost';c.removeAttribute('data-ic');c.removeAttribute('data-fs');c.removeAttribute('data-pc');c.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;$('os').append(c);D.g=c;const n=(D.ids||D.pc)?.length;if(n>1)c.insertAdjacentHTML('beforeend',`<b class="cnt">${n}</b>`)}
  if(D.k=='row')D.it.classList.add('drag')}
 if(cross(e,dx,dy))return;
 if(D.k=='win'){const w=D.w;w.x=Math.round(D.r[0]+dx);w.y=Math.round(D.r[1]+dy);place(w);D.s=snapAt(e.clientX,e.clientY);const s=$('snap');s.classList.toggle('on',!!D.s);if(D.s){const[x,y,a,b]=rect({st:D.s});Object.assign(s.style,{left:x+6+'px',top:y+6+'px',width:a-12+'px',height:b-12+'px'})}}
 else if(D.k=='rz'){const w=D.w,[x,y,a,b]=D.r,[aw,ah]=area(),d=D.d;if(d.includes('e'))w.w=clamp(a+dx,280,aw-x);if(d.includes('s'))w.h=clamp(b+dy,200,ah-y);if(d.includes('w')){const n=clamp(x+dx,0,x+a-280);w.w=x+a-n;w.x=n}if(d.includes('n')){const n=clamp(y+dy,0,y+b-200);w.h=y+b-n;w.y=n}place(w)}
 else if(D.k=='ico'){D.g.style.transform=`translate(${dx}px,${dy}px)`;const z=target(e);if(z!=D.z){D.z?.classList.remove('over');D.z=z;z?.classList.add('over')}}
 else if(D.k=='wdg')Widgets.move(D,dx,dy);
 else if(D.k=='ev')evDrag(D,e);
 else if(D.k=='row'){const o=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-id]');if(o&&o!=D.it&&o.parentNode==D.box){const k=[...D.box.children];k.indexOf(D.it)<k.indexOf(o)?o.after(D.it):o.before(D.it)}}});
/* over another screen: what is held is shown there, by the window of that screen (js/screens.js) */
function cross(e,dx,dy){const d=D,to=/^(ico|wdg|win)$/.test(d.k)&&!(d.k=='wdg'&&!d.w?.r)?Screens.at(e):null,was=d.to;d.to=to;if(was&&was.n!=to?.n)Screens.send(was.n,'ghost',null);
 if(!to){if(was){document.body.classList.remove('away');d.h?.classList.remove('going')}return false}
 const new_=was?.n!=to.n;if(!d.h){const h=d.h=d.k=='ico'?d.g:d.k=='win'?els.get(d.w.id):d.e,r=h.getBoundingClientRect();let[x,y]=[r.left,r.top];if(d.k=='ico'){x=parseFloat(h.style.left);y=parseFloat(h.style.top)}else{const o=$('desk').getBoundingClientRect(),q=d.k=='win'?d.r:d.w.r;x=o.left+q[0];y=o.top+q[1]}d.off=[d.x-x,d.y-y,h.offsetWidth,h.offsetHeight]}
 if(new_){document.body.classList.add('away');if(d.k!='ico')d.h.classList.add('going');d.z?.classList.remove('over');d.z=null;d.s='';$('snap').classList.remove('on')}
 const[gx,gy,w,h]=d.off;Screens.send(to.n,'ghost',{h:new_?d.h.outerHTML:null,x:to.x-gx,y:to.y-gy,w,t:h});return true}
Screens.hear('ghost',g=>{let e=$('far');if(!g)return e?.remove();if(g.h){e?.remove();e=document.createElement('div');e.id='far';e.inert=true;e.innerHTML=g.h;const c=e.firstElementChild;c.removeAttribute('id');c.classList.remove('going');c.style.cssText+=`;position:absolute;left:0;top:0;transform:none;width:${g.w}px;height:${g.t}px`;$('os').append(e)}if(e)e.style.translate=`${g.x}px ${g.y}px`});
/* let go over another screen: it goes there */
function send(d){const{n,x,y}=d.to,[gx,gy,w,h]=d.off,o={k:d.k,x:x-gx,y:y-gy,w,h,from:SCR};
 if(d.k=='wdg'){Widgets.land(d,false);return Screens.send(n,'land',{...o,key:d.w.k})}
 if(d.k=='win'){const{app,a,w,h}=d.w;S.wins=S.wins.filter(q=>q!=d.w);if(active==d.w.id)active=null;drawWins();drawBar();save();return Screens.send(n,'land',{...o,app,a,w,h})}
 /* the icons that stay keep their places, so none of them moves into the gap */
 if(d.e.dataset.ic){const g=layout(deskKeys());for(const k in g.at)if(!g.away.has(k))S.pos[k]={c:g.at[k].c,r:g.at[k].r};save()}
 const q=d.out;Screens.send(n,'land',{...o,x,y,key:d.key,ids:d.ids,pc:d.pc,desk:!!d.e.dataset.ic,out:q&&(q.p?{p:{...q.p},i:q.i}:{key:q.key})})}
Screens.hear('land',m=>{$('far')?.remove();onlyBg(false);closePanels();if(S.locked)return;
 if(m.k=='wdg')return Widgets.arrive(m.key,m.x-$('desk').getBoundingClientRect().left,m.y-$('desk').getBoundingClientRect().top,m.w,m.h,m.from);
 if(m.k=='win'){if(!W[m.app])return;const o=W[m.app].one&&S.wins.find(w=>w.app==m.app);if(o)closeWin(o.id);const r=$('desk').getBoundingClientRect(),w={id:uid(),app:m.app,a:m.a||{},x:Math.round(m.x-r.left),y:Math.max(0,Math.round(m.y-r.top)),w:m.w,h:m.h,st:'n',z:0,min:false};S.wins.push(w);drawWins();focusWin(w.id,true);return save()}
 const e={clientX:m.x,clientY:m.y},z=document.elementFromPoint(m.x,m.y),i=$('icons');
 landIcon({...m,z:m.out?(z&&$('desk').contains(z)?i:null):z?.closest('[data-drop]')||(z&&!z.closest('.win,#bar')?i:null),e:{dataset:m.desk?{ic:m.key}:{}}},e)});
/* a program taken out of the Start menu: the menu goes away, the windows let the desktop be seen through them */
function outGhost(h,x,y){const i=h.p?{n:h.p.n,i:h.i}:info(h.key),[w,q]=cell().map(v=>v-8),c=document.createElement('div');closePanels();document.body.classList.add('drag-out');c.className='dico b';c.id='ghost';c.style.cssText=`position:fixed;left:${x-w/2}px;top:${y-q/2}px;width:${w}px;height:${q}px`;
 c.innerHTML=`${orb(i.i,'',i.n,h.p?h.p.x||'':from_(i))}<span class="lb">${esc(i.n)}</span>`;$('os').append(c);return c}
/* returns nothing: the program stands on the desktop afterwards, where it was let go */
function takeOut(h,e){if(h.p)return dropIcon(addProg(h.p,true),e.clientX,e.clientY);const k=h.key,on=onDesk(k);if(!on)S.desk.push(k);dropIcon(k,e.clientX,e.clientY);if(!on){refresh();say(t('“{n}” is on the desktop',{n:info(k).n}),()=>{if(onDesk(k))toggleDesk(k)})}}
const target=e=>{if(D.out){const z=document.elementFromPoint(e.clientX,e.clientY);return z&&$('desk').contains(z)?$('icons'):null}const z=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');return z&&z!=D.e?z:z==D.e&&D.key.startsWith('fs:')&&D.e.dataset.fs?null:$('icons').contains(z)?$('icons'):null};
function drop(e){clearTimeout(press);const d=D;D=null;if(!d?.on)return;document.body.classList.remove('drag-'+d.k);skip=true;setTimeout(()=>skip=false,40);
 if(d.to){document.body.classList.remove('away');d.h.classList.remove('going');if(!e)Screens.send(d.to.n,'ghost',null);else{d.g?.remove();document.body.classList.remove('drag-out');return send(d)}}
 if(d.k=='win'){$('snap').classList.remove('on');if(e&&d.s){Object.assign(d.w,d.was);setSt(d.w.id,d.s)}else save()}
 else if(d.k=='rz'){save();if(d.w.app=='cal')drawBody(d.w)}
 else if(d.k=='wdg')Widgets.land(d,!!e);
 else if(d.k=='ev')evDrop(d,!!e);
 else if(d.k=='row'){d.it.classList.remove('drag');commit(d.box)}
 else if(d.k=='ico'){d.g.remove();d.z?.classList.remove('over');document.body.classList.remove('drag-out');landIcon(d,e)}}
function landIcon(d,e){if(d.out)return e&&d.z?takeOut(d.out,e):undefined;const to=e&&d.z?.dataset.drop;if(!to)return;
  if(d.pc){if(PC.is(to))return PC.drop(to,d.pc,e.ctrlKey);if(to=='desk'&&d.z.id=='icons'){const k='pc:'+d.pc[0];if(!onDesk(k))toggleDesk(k);return dropIcon(k,e.clientX,e.clientY)}return say(t('Files of the computer can’t be moved here.'))}
  if(PC.is(to))return d.e.dataset.ic&&d.z.closest('.win')?undefined:say(t('To take this out to the computer, use Save to computer.'));
  const ids=d.ids||(d.key.startsWith('fs:')?[d.key.slice(3)]:null),fromDesk=!!d.e.dataset.ic;
  if(to=='desk'&&d.z.id=='icons'){if(fromDesk)return dropIcon(d.key,e.clientX,e.clientY);moveTo(ids,'desk');dropIcon('fs:'+ids[0],e.clientX,e.clientY);return}
  if(!ids){if(to=='trash'){if(d.key!='trash'){const k=d.key,p=S.pos[k];toggleDesk(k);say(t('Shortcut removed from the desktop'),()=>{if(p)S.pos[k]=p;if(!onDesk(k))toggleDesk(k)})}}else dropIcon(d.key,e.clientX,e.clientY);return}
  if(to=='trash')trash(ids);else if(isDir(to))moveTo(ids,to)}
function commit(box){const k=box.dataset.sort,ids=[...box.children].map(c=>c.dataset.id),at=S[k].map((x,i)=>ids.includes(x.id)?i:-1).filter(i=>i>=0),l=ids.map(i=>find(k,i));at.forEach((p,i)=>S[k][p]=l[i]);save();drawDesk()}
document.addEventListener('pointerup',e=>{if(swipe!==null&&!D&&Math.abs(e.clientX-swipe)>50){skip=true;setTimeout(()=>skip=false,40);turn(e.clientX<swipe?1:-1)}swipe=null;drop(e);release()});
document.addEventListener('pointercancel',()=>{swipe=null;drop(null);release()});document.addEventListener('dragstart',e=>e.preventDefault());
document.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files'))e.preventDefault()});
document.addEventListener('drop',e=>{if(!e.dataTransfer?.files?.length)return;e.preventDefault();if(S.locked)return;const d=e.target.closest?.('[data-drop]')?.dataset.drop;if(PC.is(d))return say(t('Copy it in Windows and paste it there, or drop it on My files.'));addFiles([...e.dataTransfer.files],isDir(d)?d:'docs')});

/* ---- keys ---- */
const fullKey=()=>WinApp.on?set('full',WinApp.bare?false:!S.full||(WinApp.askFull(),true)):say(t('Full screen works only in the Windows app.'));
/* the installed Claude app; the website only where the app can't be reached, and it says so */
async function openClaude(){closePanels();const web=m=>{Launcher.web('https://claude.ai/new');say(t(m))};if(!WinApp.on)return web('The Claude app can’t be opened from here, so claude.ai opens instead.');if(WinApp.perm=='denied')return web('Opening the Claude app is not allowed yet, so claude.ai opens instead.');
 say(t('Opening the Claude app'));try{if(!await WinApp.claude())say(t('The Claude app was not found on this computer, so claude.ai opened instead.'))}catch(e){toast(t(e.code=='denied'?'Opening the Claude app is not allowed yet.':'The Claude app could not be opened.'),{title:'Claude',kind:'say',ms:9000,acts:[{n:t('Open claude.ai'),p:1,href:'https://claude.ai/new'},...(e.code=='denied'?[{n:t('Permissions'),f:()=>WinApp.manage()}]:[])]})}}
/* Windows' own File Explorer, or one of its folders */
async function openExplorer(p=''){closePanels();const n=t('File Explorer'),no=(m,a)=>toast(t(m),{title:n,kind:'say',ms:9000,acts:a?[{n:t('Permissions'),p:1,f:()=>WinApp.manage()}]:[]});if(!WinApp.on)return no('This opens only from the Windows app. A browser can’t open File Explorer.');
 try{await WinApp.explorer(p)}catch(e){e.code=='denied'?no('Opening File Explorer is not allowed yet.',1):no('Windows could not open File Explorer.')}}
const K={claude:()=>openClaude(),full:fullKey,clip:()=>openWin('clip'),search:()=>openStart(),start:()=>openStart(),settings:()=>openWin('settings'),lock,desk:showDesk,only:()=>onlyBg(),next:nextWin,close:()=>active&&closeWin(active),max:()=>active&&maxWin(active),down:()=>{const w=win(active);if(w)w.st!='n'?setSt(w.id,'n'):minWin(w.id)},left:()=>active&&setSt(active,'l'),right:()=>active&&setSt(active,'r')};
document.addEventListener('keydown',e=>{const g=e.target;if(!e.key)return;
 /* a lone Alt is not a use: js/running.js presses it when Windows refuses to bring a program forward */
 if(e.key!='Alt'&&!e.repeat)lastUse=Date.now();
 /* a key held down acts once, except where repeating is useful */
 if(e.repeat&&e.key=='Enter'&&!g.matches?.('textarea,[data-act=ckey],[data-act=turn]'))return e.preventDefault();
 const typing=g.matches?.('input:not([type=checkbox]):not([type=range]),textarea,select');
 if(e.key=='F11'&&WinApp.on&&!RK){e.preventDefault();return e.repeat?0:fullKey()}
 if(S.locked)return;if(Switch.on)return void Switch.key(e);if(RK)return record(e);
 if(onlyOn()&&(e.key=='Escape'||e.key=='Enter'||e.key==' ')){e.preventDefault();return e.repeat?0:onlyBg(false)}
 if($('dlg').open){if(e.key=='Enter'&&!e.isComposing&&g.matches('input:not([type=checkbox])')){e.preventDefault();A.ok()}return}
 if(!$('menu').hidden){const l=[...$('menu').querySelectorAll('button:not(:disabled)')],i=l.indexOf(document.activeElement);if(e.key=='Escape'){e.preventDefault();closeMenu(true)}else if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();l[(i+(e.key=='ArrowDown'?1:-1)+l.length)%l.length]?.focus()}else if(e.key=='Tab')closeMenu(true);return}
 /* Ctrl+Tab always opens the switcher, for keyboards without a usable Alt; a browser keeps it for its own tabs */
 if(e.key=='Tab'&&e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();return Switch.open(e.shiftKey?-1:1,'ctrlKey',e.code)}
 const c=combo(e),k=c&&Object.keys(S.keys).find(k=>S.keys[k]==c);if(k=='next'&&/^(Alt|Ctrl)\+/.test(c)){e.preventDefault();return Switch.open(1,c[0]=='A'?'altKey':'ctrlKey',e.code)}if(k){e.preventDefault();if(!e.repeat||k=='next')K[k]();return}
 if(e.key=='Escape'&&/^(ev|ico|wdg)$/.test(D?.k)){e.preventDefault();return drop(null)}
 if(e.key=='Escape'&&g.dataset?.pcaddr!=null){e.preventDefault();return PC.blur(winOf(g))}
 if(e.key=='Escape'&&closePanels()){e.preventDefault();return}
 if(g.matches?.('[data-sq]')){if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();if(hits.length)hi=(hi+(e.key=='ArrowDown'?1:-1)+hits.length)%hits.length;drawStart()}else if(e.key=='Enter'&&!e.isComposing){e.preventDefault();hit(hi)}return}
 if(e.key=='Enter'&&!e.isComposing&&g.matches?.('input:not([type=checkbox])')){const b=g.closest('[data-enter]');if(b){e.preventDefault();A[b.dataset.enter](b.querySelector(`[data-act="${b.dataset.enter}"]`))}return}
 const gr=g.closest?.('[data-grip]'),s={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(gr&&s){e.preventDefault();const it=gr.closest('[data-id]'),o=s<0?it.previousElementSibling:it.nextElementSibling;if(o){s<0?o.before(it):o.after(it);commit(it.parentNode);gr.focus()}return}
 /* a widget chosen with Tab: the arrow keys move it */
 if(g.dataset?.wg&&!narrow()&&!S.wglock){const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(v){e.preventDefault();return Widgets.nudge(g.dataset.wg,...v)}}
 /* desktop icons */
 const di=g.closest?.('[data-ic]');if(di){const key=di.dataset.ic,p=GRID.at[key],v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(v&&p){e.preventDefault();if(e.shiftKey&&!narrow()){moveIcon(key,clamp(p.c+v[0],0,GRID.cols-1),clamp(p.r+v[1],0,GRID.rows-1));$('icons').querySelector(`[data-ic="${CSS.escape(key)}"]`)?.focus();return}
   let b=null,bd=1e9;for(const[x,q]of Object.entries(GRID.at)){const a=(q.c-p.c)*v[0]+(q.r-p.r)*v[1],o=Math.abs((q.c-p.c)*v[1]+(q.r-p.r)*v[0]);if(a>0&&a+o*3<bd){bd=a+o*3;b=x}}if(b)$('icons').querySelector(`[data-ic="${CSS.escape(b)}"]`)?.focus();return}
  if(key.startsWith('fs:')){if(e.key=='F2'){e.preventDefault();rename(key.slice(3))}if(e.key=='Delete')trash([key.slice(3)])}return}
 const w=win(active);if(!w||typing)return;
 if(w.app=='calc'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){const m=ckeys(e.key);if(m){e.preventDefault();ckey(m)}return}
 if(w.app=='files'&&PC.is(w.a.dir))return PC.key(e,w);
 if(w.app=='files'&&w.a.dir!='@loc'){const s=[...(ts(w).sel||[])],d=w.a.dir||'root',ctrl=e.ctrlKey||e.metaKey,x=e.key.toLowerCase(),fo=g.closest?.('[data-fs]')?.dataset.fs,l=s.length?s:fo?[fo]:[];
  if(ctrl&&x=='a'){e.preventDefault();selAll(w)}else if(ctrl&&x=='v'&&d!='trash'){e.preventDefault();paste(d)}
  else if(e.key=='Backspace'&&d!='root'&&d!='trash'){e.preventDefault();goDir(w,parentOf(d)||'root')}
  else if(v2(e.key)&&fo){e.preventDefault();const a=[...els.get(w.id).querySelectorAll('[data-fs]')],i=a.findIndex(b=>b.dataset.fs==fo),n=a[clamp(i+v2(e.key),0,a.length-1)];n.focus();ts(w).sel=new Set([n.dataset.fs]);markSel(w)}
  else if(l.length){if(e.key=='Delete'){d=='trash'?purgeAsk(l):trash(l)}else if(e.key=='F2'&&d!='trash'){e.preventDefault();rename(l[0])}else if(ctrl&&(x=='c'||x=='x')&&d!='trash'){e.preventDefault();clip(x=='x'?'cut':'copy',l)}}}},true);
const v2=k=>({ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1})[k]||0;

/* the wheel moves the windows and programs on the taskbar when they do not all fit */
$('bar').addEventListener('wheel',e=>{const o=e.target.closest('.open');if(o&&o.scrollWidth>o.clientWidth&&!e.deltaX)o.scrollLeft+=e.deltaY},{passive:true});

document.addEventListener('focusout',e=>{if(e.target.dataset?.pcaddr!=null&&e.target.isConnected&&document.hasFocus()){const w=winOf(e.target);setTimeout(()=>{if(w&&!els.get(w.id)?.querySelector('[data-pcaddr]:focus'))PC.blur(w)},150)}});
/* ---- typing and switches ---- */
document.addEventListener('input',e=>{const g=e.target,d=g.dataset;if(!d)return;
 if(d.sq!=null){startQ=g.value;hi=0;drawStart()}
 else if(d.note){const n=find('notes',S.cur);n[d.note]=g.value;n.at=Date.now();saveSoon();els.get(winOf(g).id).querySelector('.nl').innerHTML=nlist()}
 else if(d.text){const f=find('fs',d.text);if(f){f.b=g.value;f.at=Date.now();saveSoon()}}
 else if(d.fq!=null){const w=winOf(g);ts(w).q=g.value;ts(w).sel=new Set();if(PC.is(w.a.dir))PC.filter(w);else{els.get(w.id).querySelector('.pane').innerHTML=paneHtml(w);markSel(w)}}
 else if(d.setq!=null){const w=winOf(g);ts(w).q=g.value;const m=els.get(w.id).querySelector('.smain');m.innerHTML=setBody(w);m.scrollTop=0;els.get(w.id).querySelectorAll('.slist button').forEach(b=>!g.value&&b.dataset.v==(w.a.cat||'look')?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
 else if(d.glass!=null){S.glass=+g.value;paint();saveSoon()}
 else if(d.ck!=null){S.cksize=+g.value;g.nextElementSibling.textContent=g.value+'%';paint();saveSoon()}
 else if(d.tmv!=null){Tmr.setVol(+g.value);g.nextElementSibling.textContent=g.value+'%'}
 else if(d.mxs!=null)Mixer.slide(g)
 else if(d.clq!=null)Clip.seek(winOf(g),g.value)
 else if(d.dim!=null){S.dim=+g.value;paint();saveSoon()}
 else if(d.ckf!=null){const q=fold(g.value);g.parentNode.querySelectorAll('label.ck').forEach(l=>l.style.display=fold(l.textContent).includes(q)?'':'none')}
 if(d.dr)draft(d.dr,g.value)});
document.addEventListener('change',e=>{const g=e.target,d=g.dataset;if(d.set)set(d.set,g.checked);else if(d.glass!=null)refresh();else if(d.boot)toggleBoot(d.boot);else if(d.gmx)Game.flip(d.gmx,g.checked);else if(d.alarm)Tmr.flip(d.alarm,g.checked);else if(d.tidy)Space.toggle(d.tidy,g.checked);else if(g.id=='up'){const l=[...g.files];g.value='';addFiles(l,upTo)}});

/* ---- bubble effect: a small thing grows more than a wide one, so each gains about the same few pixels (css: --bz) ---- */
document.addEventListener('pointerover',e=>{if(e.pointerType=='touch')return;for(let b=e.target.closest?.('button,.b,.item,.srw,.hit');b;b=b.parentElement?.closest('.item,.srw,.hit')){if(b.contains(e.relatedTarget))break;const w=Math.max(b.offsetWidth,b.offsetHeight);if(w)b.style.setProperty('--bz',(1+clamp(7/w,.012,.13)).toFixed(3))}});

/* ---- other tabs, clock, screen size ---- */
/* the other copy of this page saved something: show it. While a question is open or something is dragged, a little later */
let redraw=false;function otherCopy(){if($('dlg').open||D||down){redraw=true;return}redraw=false;pic=get('dm-pic')||'';if(!pic)S.usePic=false;paint();refresh();if(S.locked&&$('lock').hidden)lock();else if(!S.locked&&!$('lock').hidden)unlock()}
/* what the main window keeps apart from the rest */
window.addEventListener('storage',e=>{const k=e.key||'';if(k=='dm-bell'){Bell.reread();calm(()=>{drawBar();drawCenter()})}else if(k=='dm-clip'||k=='dm-scr'){Watch.reread();calm(()=>{if(k=='dm-scr')Widgets.redo('scr');S.wins.filter(w=>w.app==(k=='dm-scr'?'use':'clip')).forEach(drawBody)})}else if(k.startsWith('dm-th-')){Pics.load();paint();refresh()}});
window.addEventListener('storage',e=>{if(e.key=='dm3'&&e.newValue&&takeOver())otherCopy()});$('dlg').addEventListener('close',()=>{if(redraw)setTimeout(otherCopy)});
const flush=()=>{if(lateSave)save()};window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>document.hidden&&flush());
new MutationObserver(()=>{if(S.mode=='auto'){paint();refresh()}}).observe(root,{attributes:true,attributeFilter:['data-theme']});sysLight.addEventListener('change',()=>{if(S.mode=='auto'){paint();refresh()}});
window.addEventListener('launcher-host',()=>refresh());
/* in the Windows app the wallpaper rests while another program is in front */
/* the background comes to rest when another program has been in front for long. Asked by time: a click into YouTube's player takes the
   focus from this page although its window is still in front, and coming back to the player gives no event */
let gone=0;const here=()=>{gone=0;Wall.rest(Game.man&&S.gmbg)};window.addEventListener('focus',here);setInterval(()=>{if(!WinApp.on||Screens.near)here();else if(++gone>=45||Game.still)Wall.rest(true)},1000);
let day=T(),wasNarrow=narrow();
new ResizeObserver(()=>{if(D)return;drawDesk();S.wins.forEach(place);if(wasNarrow!=narrow()){wasNarrow=narrow();drawBar()}}).observe($('desk'));
window.addEventListener('resize',()=>{if(wasNarrow!=narrow()){wasNarrow=narrow();drawBar();S.wins.forEach(place)}});
function dueNote(){if(!S.ntOn||!S.ntDue||S.due==T())return;const n=S.tasks.filter(x=>!x.done&&x.d==T()).length,o=S.tasks.filter(x=>!x.done&&x.d&&x.d<T()).length;if(!n&&!o)return;S.due=T();notify(o?(n?'Due today: {n}. Overdue: {o}.':'Overdue tasks: {o}.'):'Tasks due today: {n}.',{n,o},'win:tasks')}
setInterval(()=>{const c=clock(),b=bigClock();document.querySelectorAll('[data-clock]').forEach(e=>{const v=e.dataset.clock=='big'?b:c;if(e.innerHTML!=v)e.innerHTML=v});if(day!=T()){day=T();refresh();if(S.locked)drawLock()}pinTick();Screens.sync();if(SCR)return;dueNote();remTick();if(S.lockMin&&!S.locked&&Date.now()-lastUse>S.lockMin*6e4)lock()},1000);

/* ---- start ---- */
S.wins=S.wins.filter(w=>w.app!='text'&&w.app!='image'||find('fs',w.a.id)&&!inTrash(find('fs',w.a.id)));
paint();$('os').dataset.side=side();$('os').classList.toggle('hide',S.hide);active=top_()?.id||null;refresh();save();
if(SCR){document.title='Desktop Manager '+(SCR+1);Screens.send(0,'hello')}
else for(const k of S.boot)if(k.startsWith('win:')&&info(k)&&!S.wins.some(w=>w.app==k.slice(4)))openWin(k.slice(4));
/* Startup programs: the Windows app starts them itself, once per opening; a browser needs a click for each. */
async function startPrograms(){while(WinApp.busy)await new Promise(r=>setTimeout(r,300));const l=S.boot.filter(k=>k.startsWith('app:')&&info(k)).map(k=>info(k).x),again=(()=>{try{const v=sessionStorage.getItem('dm-booted');sessionStorage.setItem('dm-booted','1');return v||WinApp.rebuilt}catch(e){return''}})();
 const own=x=>Launcher.plan(x)=='host'&&WinApp.perm=='granted'&&WinApp.trusted(x),h=l.filter(own),r=l.filter(x=>!own(x)&&Launcher.plan(x)!='none');if(!again)h.forEach(run);
 if(r.length)toast(Launcher.hostName?t('These need a click first.'):t('A browser starts programs only after a click.'),{title:t('Startup programs'),stay:true,kind:'boot',acts:r.map(x=>({n:x.n,hold:1,f:()=>run(x)}))})}
Promise.race([WinApp.ready,new Promise(r=>setTimeout(r,window.claude?.use?20000:2500))]).then(()=>SCR||startPrograms());
if(S.locked||S.lockStart&&!SCR)lock();else if(!SCR)dueNote();
