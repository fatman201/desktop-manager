'use strict';
/* =====================================================================
   Edge: this taskbar over other programs (Windows app only).

   While another program is in front, the helper of js/running.js keeps a thin,
   invisible strip over the edge where the taskbar of Windows hides, so that
   one stays away. The mouse on the strip asks for
   the taskbar (show); the helper draws it from the buttons of #bar, and tells
   which one was clicked (hit). Nothing of Windows is hidden or changed.
   ===================================================================== */
const Edge=(()=>{
 let keys=[],last=0;
 const one=(e,ink)=>{const a=e.dataset.act,v=e.dataset.v||'',n=e.getAttribute('aria-label')||'',x={a,v,n,s:0};
  if(a=='task'){const w=win(v);if(!w)return;return{...x,n:wtitle(w),s:1,p:Switch.sign({i:W[w.app].i})}}
  if(a=='ext'){const g=Running.groups().find(g=>g.key==v);if(!g)return;return{...x,n:g.w.length==1?g.w[0].title:g.n,s:g.w.some(w=>w.id==Running.fg)?2:1,p:Switch.sign({i:g.i,x:1,s:g.n})}}
  if(e.matches('.clk'))return{...x,a_:clock(),b_:long(T(),{month:'short',day:'numeric'})};
  const d=e.querySelector('svg.i path')?.getAttribute('d');return d&&{...x,p:Switch.line(d,ink)}};
 async function show(){if(S.locked||Game.on||Date.now()-last<500)return;last=Date.now();drawBar();const c=Switch.look(),l=[];let g='';
  for(const e of $('bar').querySelectorAll('button')){if(e.matches('.obg,.sd'))continue;const x=one(e,c[1]);if(!x)continue;const k=x.a=='task'?'t':x.a=='ext'?'e':'o'+(l.some(y=>y.k=='t'||y.k=='e'));if(g&&k!=g)l.push({k:g,n:'',s:9});g=k;l.push({...x,k})}
  keys=l;await Running.bar(c,l.map(x=>({n:x.n,s:x.s,p:x.p,a:x.a_,b:x.b_})))}
 async function hit(i){lastUse=Date.now();const x=keys[i];
  if(x?.a=='ext'){const g=Running.groups().find(g=>g.key==x.v);if(!g)return;const ids=Switch.last(g.w.map(w=>'x:'+w.id)).map(k=>k.slice(2)),at=ids.indexOf(Running.fg);
   if(at<0)return Running.front(ids[0]);return ids.length==1?Running.small(ids[0]):Running.front(ids.at(-1))}
  onlyBg(false);closePanels();await Running.home();if(!x)return;if(x.a=='task')return win(x.v)&&focusWin(x.v,true);if(x.a=='spot'&&!$('sp').hidden)return;
  [...$('bar').querySelectorAll(`[data-act="${x.a}"]`)].find(e=>(e.dataset.v||'')==x.v)?.click()}
 return{show,hit}})();
