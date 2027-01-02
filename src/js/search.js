'use strict';
/* The search in the Start menu, the programs installed on this computer, and the power button. */

/* ---- installed programs: read from Windows by the Windows app, remembered between openings ---- */
const Progs=(()=>{let l=(parse(get('dm-prog'))||[]).filter?.(p=>p&&typeof p.n=='string'&&(WinApp_ok(p))).slice(0,3000)||[],at=0,st='';
 function WinApp_ok(p){return typeof p.x=='string'&&typeof p.l=='string'&&(Launcher.cleanLink(p.l)||p.x)}
 async function read(again){if(!WinApp.on||WinApp.perm!='granted'||st=='load'||!again&&at&&Date.now()-at<6e5)return;st='load';drawStart(true);
  try{l=(await WinApp.installed(true)).map(({n,x,l=''})=>({n,x,l}));at=Date.now();st='ok';put('dm-prog',JSON.stringify(l))}catch(e){st='fail'}calm(draw_)}
 const draw_=()=>drawStart(true);
 return{read,forget(){l=[];at=0;put('dm-prog',null)},get list(){return WinApp.on&&WinApp.perm=='granted'?l:[]},get state(){return st}}})();
/* a program of this list as an app of this desktop */
const progApp=(p,id='')=>({id,n:p.n,i:guess(p.n,'app'),l:p.l,u:'',x:p.x,ok:false});
function addProg(p,desk){const a=progApp(p,uid()),k='app:'+a.id,o='x:'+(p.x||p.l);WinApp.trust(a);S.apps.push(a);if(S.use[o]){S.use[k]=S.use[o];delete S.use[o]}if(desk){S.desk.push(k);Screens.bring(k)}upd();
 say(t(desk?'“{n}” is on the desktop':'“{n}” was added to your apps',{n:p.n}),()=>{S.apps=S.apps.filter(x=>x!=a&&x.id!=a.id);S.desk=S.desk.filter(x=>x!=k);delete S.pos[k];upd()});return k}

/* ---- what is used often: each use counts, and slowly fades ---- */
const today_=()=>Math.floor(Date.now()/864e5),useOf=k=>{const u=S.use[k];return u?u[0]*.97**Math.max(0,today_()-u[1]):0};
function useKey(k){S.use[k]=[Math.round((useOf(k)+1)*100)/100,today_()];const l=Object.keys(S.use);if(l.length>200)l.sort((a,b)=>useOf(a)-useOf(b)).slice(0,l.length-200).forEach(x=>delete S.use[x]);saveSoon()}

/* ---- how well a name fits: 4 the same, 3 a word of it starts so, 2 somewhere in it, 1 with typing mistakes, 0 not ---- */
/* letters to change so that q becomes the beginning of w; two swapped letters count once */
function typos(q,w){let a=[],b=Array.from({length:w.length+1},(_,i)=>i),c;for(let i=1;i<=q.length;i++){c=[i];for(let j=1;j<=w.length;j++){c[j]=Math.min(b[j]+1,c[j-1]+1,b[j-1]+(q[i-1]!=w[j-1]));if(i>1&&j>1&&q[i-1]==w[j-2]&&q[i-2]==w[j-1])c[j]=Math.min(c[j],a[j-2]+1)}a=b;b=c}return Math.min(...b)}
const words_=s=>s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function fits(q,names,more=''){let best=0;for(const name of names){const n=fold(name);if(n==q)return 4;const w=words_(n),j=w.join(''),qw=words_(q);if(n.startsWith(q)||j.startsWith(q.replace(/ /g,''))||qw.length&&qw.every(x=>w.some(y=>y.startsWith(x)))||q.length>1&&w.length>1&&w.map(x=>x[0]).join('').startsWith(q))best=Math.max(best,3);else if(n.includes(q))best=Math.max(best,2);
  else if(!best&&q.length>3){const m=q.length>6?2:1,s=q.replace(/ /g,'');if([...w,j].some(x=>x.length>=s.length-m&&typos(s,x.slice(0,s.length+m))<=m))best=1}}
 return best>1?best:words_(fold(more)).some(x=>x.startsWith(q))?3:best}

/* ---- the results: programs first, those used often in front ---- */
function results(q0){const q=fold(q0),R=[],P=[],m=(...s)=>fold(s.join(' ')).includes(q),add=(i,n,k,f,s)=>R.push({i,n,k,f,s});
 const prog=(f,i,n,k,go,o)=>f&&P.push({f,i,n,k,f_:go,u:useOf(o.key||'x:'+(o.p.x||o.p.l)),...o}),on=WinApp.on;
 for(const id in SYS)if(id=='claude'||id=='explorer'||on)prog(fits(q,id=='claude'?[t('Open Claude'),'Claude']:[t(SYS[id].n),SYS[id].n],SYS[id].w),SYS[id].i,id=='claude'?t('Open Claude'):t(SYS[id].n),id=='claude'?'App':'Windows',()=>openKey('sys:'+id),{key:'sys:'+id});
 S.apps.forEach(x=>prog(fits(q,[x.n,...WinApp.names(x)]),x.i,x.n,'App',()=>openKey('app:'+x.id),{key:'app:'+x.id}));
 for(const k in W)if(!W[k].hid)prog(fits(q,[t(W[k].n),W[k].n],W[k].s),W[k].i,t(W[k].n),'Window',()=>openKey('win:'+k),{key:'win:'+k});prog(fits(q,[t('Trash'),'Trash']),'trash',t('Trash'),'Window',()=>openKey('trash'),{key:'trash'});
 if(Progs.list.length){const has=new Set(S.apps.flatMap(a=>[a.x&&a.x.toLowerCase(),fold(a.n),...WinApp.names(a)]).concat(Object.values(SYS).flatMap(s=>[fold(s.n),fold(t(s.n)),...(s.same||[])])));
  Progs.list.forEach(p=>{if(!has.has(fold(p.n))&&!(p.x&&has.has(p.x.toLowerCase())))prog(fits(q,[p.n]),guess(p.n,'app'),p.n,'Installed program',()=>{useKey('x:'+(p.x||p.l));const a=progApp(p);WinApp.trust(a);run(a)},{p})})}
 if(on)for(const k in PW)prog(fits(q,[t(PW[k].n),PW[k].n],PW[k].w)>1?2:0,PW[k].i,t(PW[k].n),'Power',()=>power(k),{key:'pw:'+k,line:1});
 P.sort((a,b)=>b.f-a.f&&(a.f<2||b.f<2||a.f>3||b.f>3)?b.f-a.f:b.u-a.u||b.f-a.f||!!a.p-!!b.p||a.n.length-b.n.length);
 Running.groups().forEach(g=>g.w.forEach(w=>m(w.title,g.n)&&add(g.i,w.title,'Open program',()=>Running.front(w.id))));
 S.links.forEach(x=>m(x.n,x.u)&&R.push({i:x.i,n:x.n,k:'Website',key:'link:'+x.id,f:()=>openKey('link:'+x.id)}));
 S.ev.map(v=>m(v.t,v.p,v.n)&&!(v.of&&m(find('ev',v.of)?.t||'')&&v.at<T())&&Ev.near(v,T())).filter(Boolean).sort((a,b)=>(a.e<T())-(b.e<T())||(a.e<T()?b.d.localeCompare(a.d):a.d.localeCompare(b.d))).slice(0,20).forEach(o=>add('cal',o.v.t,'Event',()=>{calGo(o.d);evForm(o)},evWhen(o)));
 S.tasks.forEach(x=>m(x.t)&&add('check',x.t,x.done?'Done task':'Task',()=>{openWin('tasks');etask(x)}));S.notes.forEach(x=>m(x.title,x.body)&&add('note',noteName(x),'Note',()=>{S.cur=x.id;openWin('notes');drawBody(S.wins.find(w=>w.app=='notes'))}));
 S.fs.forEach(x=>!x.del&&!inTrash(x)&&m(x.n,x.b)&&add(info('fs:'+x.id).i,x.n,x.k=='dir'?'Folder':'File',()=>fopen(x.id)));S.ws.forEach(x=>m(x.n)&&add('layers',x.n,'Workspace',()=>openWin('ws')));S.files.forEach(x=>m(x.n,x.path)&&add('folder',x.n,'Location',()=>openWin('files',{dir:'@loc'})));
 SET.forEach(r=>setMatch(r,q)&&add('tune',t(r.n),'Setting',()=>{const w=openWin('settings',{cat:r.c});ts(w).q='';drawBody(w);flash(w,r)}));
 const o=p=>({...p,f:p.f_,orb:!p.line}),sure=P.filter(p=>p.f>1).map(o),maybe=P.filter(p=>p.f==1).slice(0,6).map(o),l=[...sure.slice(0,40),...R,...maybe].slice(0,70);
 if(!sure.length&&!R.length)l.push({i:'globe',n:t('Search the web for “{q}”',{q:q0}),k:'Website',web:1,f:()=>Launcher.web('https://www.google.com/search?q='+encodeURIComponent(q0))});
 return l}
const hit=i=>{const h=hits[i];if(!h)return;closePanels();h.f()};
/* what the right button offers on a result */
function hitMenu(h){if(!h)return null;if(h.key&&!h.line)return keyMenu(h.key);return[{n:t('Open'),i:'app',f:()=>{closePanels();h.f()}},...(h.p?[{n:t('Add to desktop'),i:'desk',f:()=>addProg(h.p,true)},{n:t('Add to my apps'),i:'plus',f:()=>addProg(h.p)}]:[])]}
/* one line under the results about the programs of this computer */
function progLine(){const b=(a,n)=>`<button data-act="${a}">${t(n)}</button>`,s=x=>`<span class="grow">${t(x)}</span>`;
 const h=!WinApp.on?!hits.some(h=>!h.web)&&s('The programs installed on the computer are found only by the Windows app.'):WinApp.perm=='prompt'?s('To search every program on this computer, allow starting programs.')+b('wallow','Allow'):WinApp.perm=='denied'?s('Starting programs is not allowed yet.')+b('wman','Permissions'):Progs.state=='load'&&!Progs.list.length?s('Reading the installed programs'):Progs.state=='fail'?s('Windows did not return the list of programs.')+b('progs','Try again'):'';
 return h?`<div class="shint mute small">${h}</div>`:''}

/* ---- parts of Windows ---- */
async function openPart(id){closePanels();const n=t(SYS[id].n),no=(m,a)=>toast(t(m,{n}),{title:n,kind:'say',ms:9000,acts:a?[{n:t('Permissions'),p:1,f:()=>WinApp.manage()}]:[]});if(!WinApp.on)return no('This opens only from the Windows app.');
 try{await WinApp.part(id)}catch(e){e.code=='denied'?no('Starting programs is not allowed yet.',1):no('Windows could not open this: {n}')}}

/* ---- shut down, restart, sleep, sign out, lock: only in the Windows app ---- */
const PW={off:{n:'Shut down',i:'power',w:'kikapcsolás power off turn off',a:1},re:{n:'Restart',i:'restart',w:'reboot',a:1},sleep:{n:'Sleep',i:'moon',w:'altatás alvás'},out:{n:'Sign out',i:'out',w:'logout log off',a:1},wlock:{n:'Lock Windows',i:'lock',w:'zárolás képernyőzár'}};
const powerMenu=()=>[...(WinApp.on?[]:[{n:t('Works only in the Windows app.'),i:'info',dis:true},'-']),...Object.keys(PW).flatMap(k=>[k=='sleep'?'-':null,{n:t(PW[k].n),i:PW[k].i,dis:!WinApp.on,f:()=>power(k)}])].filter(Boolean);
function power(k){closePanels();if(!WinApp.on)return say(t('Works only in the Windows app.'));if(!PW[k].a)return doPower(k);
 const l=[...new Set(Running.groups().map(g=>g.n))].slice(0,8).join(', ');
 ask({title:t({off:'Shut down the computer?',re:'Restart the computer?',out:'Sign out of Windows?'}[k]),note:(l?t('Open programs: {l}.',{l})+' ':'')+t('Save your work first. No program is closed by force: if one reports unsaved work, Windows waits and asks you.'),ok:t(PW[k].n),safe:1,save:()=>{form.after=()=>doPower(k);return null}})}
async function doPower(k){const n=t(PW[k].n);save();try{await WinApp.power(k);if(PW[k].a)toast(t('Windows took the request. If a program holds it up, Windows asks you.'),{title:n,kind:'power',ms:9000})}
 catch(e){toast(e.code=='denied'?t('Starting programs is not allowed yet.'):k=='sleep'?t('This computer did not go to sleep this way.'):t('Windows refused this (code {c}).',{c:e.message}),{title:n,kind:'power',stay:true,acts:e.code=='denied'?[{n:t('Permissions'),p:1,f:()=>WinApp.manage()}]:[]})}}
