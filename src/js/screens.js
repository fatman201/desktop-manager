'use strict';
/* =====================================================================
   SCREENS: the same desktop on more than one monitor (Windows app only).

   Every other monitor gets a window of its own (program/app/main.js) with
   this same page, opened as ?side=1, 2, ... SCR is that number; 0 is the
   main window. All of them share one set of data: each saves to the same
   place and takes over what another one saved (js/data.js). S.mon says
   what stands on another screen than the main one:
     'app:x1', 'fs:x2', ...  an icon       'wg:note'  a widget
     'no:clk1'               the clock is hidden on that screen only
   The clock and the date are on every screen, each in its own place.

   What may run only once runs in the main window: the helpers, messages,
   alarms, updates. The other windows ask it over a BroadcastChannel,
   which only pages of this program can hear.
   ===================================================================== */
const SCR=Math.max(0,Math.min(9,parseInt(new URLSearchParams(location.search).get('side'))||0));
const Screens=(()=>{
 const ch=typeof BroadcastChannel=='function'?new BroadcastChannel('dm-screens'):null,ears=new Map(),wait=new Map();let l=[],n=0,api=null,asked=null,shut=false,shared={},told='';
 let count=SCR;if(!SCR)try{count=Math.min(9,+localStorage.getItem('dm-sides')||0)}catch(e){}
 const send=(to,k,v)=>ch?.postMessage({to,f:SCR,k,v}),all=(k,v)=>send(-1,k,v),hear=(k,f)=>ears.set(k,f);
 const ask=(to,k,v)=>new Promise((ok,no)=>{const id=SCR+'-'+ ++n;wait.set(id,{ok,no});ch.postMessage({to,f:SCR,k,v,id})});
 if(ch)ch.onmessage=async({data:m})=>{if(!m||m.to!==SCR&&m.to!==-1)return;
  if(m.k=='re'){const w=wait.get(m.id);wait.delete(m.id);if(w)m.err?w.no(Object.assign(new Error(m.err.m),{code:m.err.c})):w.ok(m.v);return}
  const f=ears.get(m.k);if(!m.id)return f?.(m.v,m.f);
  let r={};try{r.v=await f(m.v,m.f)}catch(e){r={err:{m:String(e?.message||e),c:e?.code||''}}}ch.postMessage({to:m.f,k:'re',id:m.id,...r})};
 /* the list of screens from the program */
 function take(x){if(!Array.isArray(x))return;l=x;const c=SCR?Math.max(SCR,x.filter(s=>s.n&&s.on).length):x.filter(s=>s.n&&s.on).length;if(c==count)return;count=c;if(!SCR)put('dm-sides',c||null);if(D)drop(null);calm(refresh)}
 const can=()=>!!api,want=()=>!shut&&can()&&S.twin=='full'&&S.full;
 function attach(d){api=d.sides||null;if(!api){take([]);return}api.on(take);if(SCR)api.open(true).then(take,()=>{});sync()}
 let nearAt=0;hear('near',v=>{nearAt=Date.now();if(v>lastUse)lastUse=v});
 /* the main window opens and closes the others, and tells them once a second what they can't find out themselves */
 function sync(){if(SCR){if(document.hasFocus())send(0,'near',lastUse);return}const w=want();if(api&&w!==asked){asked=w;api.open(w).then(take,()=>asked=null)}if(!count||!w)return;
  const v={play:Game.play,low:Game.low,still:Game.still,quiet:Game.quiet,man:Game.man,near:document.hasFocus(),song:Widgets.song()},j=J_(v);if(j!=told){told=j;all('state',v)}}
 hear('state',v=>{const s=J_(shared.song);shared=v;if(s!=J_(v.song))Widgets.redo('mus')});hear('hello',()=>told='');
 /* which screen something stands on. What belongs to a screen that is not there stands on the main one */
 const of=k=>{const s=S.mon[k]||0;return s<=count?s:0},here=k=>of(k)==SCR,bring=(k,n=SCR)=>{if(n)S.mon[k]=n;else delete S.mon[k]};
 /* the mouse outside of this window while something is dragged: on which screen, and where there. All in real pixels: the scales may differ */
 function at(e){const o=l[SCR];if(!o||!count)return null;const k=o.px.width/innerWidth,x=o.px.x+e.clientX*k,y=o.px.y+e.clientY*k,inn=b=>x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height;if(inn(o.px))return null;
  const s=l.find(s=>s!=o&&(!s.n||s.on)&&inn(s.px));return s?{n:s.n,x:(x-s.px.x)/s.px.width*s.bounds.width,y:(y-s.px.y)/s.px.height*s.bounds.height}:null}
 return{send,all,/* before a restart, which closes the first window it finds */async close(){shut=true;if(api&&!SCR)await api.open(false).catch(()=>{})},hear,ask,attach,sync,can,of,here,bring,at,get count(){return count},get state(){return shared},get handle(){return l[SCR]?.h||''},get list(){return l},
  /* one of the windows of this program is in use */
  get near(){return document.hasFocus()||(SCR?!!shared.near:Date.now()-nearAt<1700)}}
})();
