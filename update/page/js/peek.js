'use strict';
/* =====================================================================
   Peek: a small picture of a program over its button on the taskbar.

   The mouse rests on the button of an open window: a card with its name,
   its picture and an X comes up next to the taskbar. A click on the card
   opens the window, the X closes it.
   Windows of this desktop are copied by the page (js/switch.js, small).
   Windows of Windows programs are drawn by the helper of js/running.js,
   which has live pictures of them; without it their card shows the icon.
   Over other programs (js/edge.js) the helper draws all of them.
   ===================================================================== */
const Peek=(()=>{
 const CW=212,CH=160,PW=192,PH=112,GAP=10,PAD=10,REST=380;
 /* now: {k: which button, l: its windows, r: its place, far: on the taskbar over other programs, drawn: by the helper} */
 let now=null,box=null,timer=0,off=0,muted='',turn=0,again=0,wait=()=>{};
 const id=(a,v)=>a+':'+v;
 function wins(a,v){if(a=='task'){const w=win(+v)||win(v);return w?[{w,i:W[w.app].i,n:wtitle(w),min:w.min}]:[]}
  const g=a=='ext'&&Running.groups().find(g=>g.key==v);return g?g.w.map(x=>({x,i:g.i,s:g.n,n:x.title||g.n,min:x.min})):[]}
 const face=o=>orb(o.i,'',o.x?o.s:'',o.x?Running.from(o.x):null);
 const html=l=>`<div class="pkl">${l.map((o,i)=>`<div class="pko" data-pk="${i}"><div class="pkh">${face(o)}<span class="cut">${esc(o.n)}</span><button class="pkx" data-pkx="${i}" tabindex="-1" aria-label="${t('Close window')}: ${esc(o.n)}">${ic('x')}</button></div><div class="tswp" inert>${face(o)}</div></div>`).join('')}</div>`;
 /* next to the button b, inside W x H. bar: the place of the taskbar */
 function place(n,b,bar,s,W,H){const flat=s=='top'||s=='bottom',room=flat?W-16:H-16,one=flat?CW+GAP:CH+GAP,fit=Math.max(1,Math.floor((room-2*PAD+GAP)/one)),lines=Math.ceil(n/fit),cols=flat?Math.min(n,fit):lines,rows=flat?lines:Math.min(n,fit);
  const w=cols*(CW+GAP)-GAP+2*PAD,h=rows*(CH+GAP)-GAP+2*PAD,c=(v,m)=>Math.max(8,Math.min(v,m-8));
  return{cols,w,h,x:c(flat?b.left+b.width/2-w/2:s=='left'?bar.right+8:bar.left-w-8,W-w),y:c(flat?(s=='top'?bar.bottom+8:bar.top-h-8):b.top+b.height/2-h/2,H-h)}}
 const make=(l,z)=>{const e=document.createElement('div');e.id='pk';e.className='card';e.style.cssText=`left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px`;e.innerHTML=html(l);return e};
 const able=()=>Running.way==1&&Running.state=='on';
 /* ---- drawn by this page ---- */
 function here(l,z){const e=make(l,z),old=box;box=e;document.body.append(e);e.querySelectorAll('.tswp').forEach((p,i)=>l[i].w&&Switch.small({...l[i],min:false},p));old?old.remove():anim(e,[{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],130)}
 /* ---- drawn by the helper: the same card, as pictures ---- */
 async function pic(w,k){const e=els.get(w.id);if(!e)return'';const hid=e.hidden;e.hidden=false;const c=document.createElement('canvas');c.width=PW*k;c.height=PH*k;const W=e.offsetWidth,H=e.offsetHeight,s=Math.min(PW/W,PH/H),old=e.style.cssText;let p;
  try{e.style.scale='none';e.style.transform='none';e.style.transition='none';p=Skin.read(e)}finally{e.style.cssText=old;e.hidden=hid}
  if(!W)return'';
  const d=await Skin.draw(p,k*s*1.5),i=new Image();i.src='data:image/png;base64,'+d.d;await i.decode();const x=c.getContext('2d');x.imageSmoothingQuality='high';x.beginPath();x.roundRect((PW-W*s)/2*k,(PH-H*s)/2*k,W*s*k,H*s*k,6*k);x.clip();x.fillStyle=getComputedStyle(e).getPropertyValue('--solid');x.fillRect(0,0,c.width,c.height);x.drawImage(i,(PW-W*s)/2*k,(PH-H*s)/2*k,W*s*k,H*s*k);return c.toDataURL('image/png').split(',')[1]}
 async function sent(l,z,b,far,me){const k=Skin.k,VW=far?screen.width:innerWidth,VH=far?screen.height:innerHeight,q=v=>Math.round(v*k),e=make(l,z);
  const p=Skin.stage(e,()=>{const need=Glass.need('card',e,{left:z.x,top:z.y,right:z.x+z.w,bottom:z.y+z.h,width:z.w,height:z.h});if(need)e.style.setProperty('--need',need);const cs=getComputedStyle(e),v=x=>Skin.argb(cs.getPropertyValue(x));
   return{bg:cs.backgroundColor,turn:Math.round(2*parseFloat(cs.borderTopLeftRadius))||48,c:['--solid','--ink','--accent','--tile'].map(v),a:[...e.querySelectorAll('.pko')].map(o=>[Skin.read(o.querySelector('.tswp .orb')),Skin.read(o.querySelector('.pkh'),new Set(o.querySelectorAll('.pkx')))])}});
  const[wall,...d]=await Promise.all([Skin.behind(VW,VH),...p.a.map(async([o,h],i)=>[l[i].w&&await pic(l[i].w,k).catch(()=>'')||(await Skin.draw(o,k,14)).d,(await Skin.draw(h,k)).d])]);
  const c=document.createElement('canvas');c.width=z.w;c.height=z.h;const x=c.getContext('2d');x.drawImage(wall.c,z.x*wall.k,z.y*wall.k,z.w*wall.k,z.h*wall.k,0,0,z.w,z.h);x.fillStyle=p.bg;x.fillRect(0,0,z.w,z.h);
  if(me!=turn)return;return Running.peep([0,...p.c,p.turn,c.toDataURL('image/jpeg',.92).split(',')[1],Math.round(k*1000),z.cols,far?0:Running.me,q(b.left),q(b.top),q(b.width),q(b.height),q(z.x),q(z.y),q(z.w),q(z.h)],l.map((o,i)=>[o.x?o.x.id:0,d[i][0],d[i][1],'']))}
 function show(n){const me=++turn,W_=n.far?screen.width:innerWidth,H_=n.far?screen.height:innerHeight,s=n.side,z=place(n.l.length,n.r,n.bar,s,W_,H_),was=now;clearTimeout(off);
  n.drawn=n.far||n.l[0].x&&able();now=n;$('os').classList.add('pkon');
  if(!n.drawn){if(was?.drawn)Running.peep();return here(n.l,z)}
  sent(n.l,z,n.r,n.far,me).then(ok=>{if(me!=turn)return;if(ok===false)throw 0;box?.remove();box=null},()=>{throw 0}).catch(()=>{if(me!=turn)return;if(n.far)return gone();n.drawn=false;here(n.l,z)})}
 function gone(){turn++;clearTimeout(timer);timer=0;clearTimeout(off);now=null;box?.remove();box=null;$('os').classList.remove('pkon')}
 function close(){if(now?.drawn)Running.peep();gone()}
 /* ---- what the mouse does on this page ---- */
 const ok=()=>S.peek&&!S.locked&&!onlyOn()&&$('start').hidden&&$('center').hidden&&$('menu').hidden&&!Switch.on;
 function over(e){if(e.pointerType!='mouse')return;const b=e.target.closest?.('#bar :is([data-act=task],[data-act=ext])');
  if(!b){if(!e.target.closest?.('#bar'))muted='';clearTimeout(timer);timer=0;if(box?.contains(e.target))return clearTimeout(off);if(now&&!now.far&&!now.drawn){clearTimeout(off);off=setTimeout(close,300)}return}
  const k=id(b.dataset.act,b.dataset.v);if(k!=muted)muted='';clearTimeout(timer);timer=0;if(now&&!now.far&&now.k==k)return clearTimeout(off);if(e.buttons||muted||!ok())return;
  /* from one button to the next at once, but not while the mouse only crosses it on its way to the picture */
  wait=()=>{clearTimeout(timer);timer=setTimeout(open_,now?120:REST)};const open_=()=>{timer=0;if(!try_()&&now&&!now.far)close()},try_=()=>{const b=[...document.querySelectorAll('#bar .open button')].find(e=>id(e.dataset.act,e.dataset.v)==k);if(!b?.matches(':hover')||!ok())return false;const l=wins(b.dataset.act,b.dataset.v);if(l.length)show({k,a:b.dataset.act,v:b.dataset.v,l,r:b.getBoundingClientRect(),bar:$('bar').getBoundingClientRect(),side:side()});return!!l.length};clearTimeout(off);
  /* the wallpaper for the helper's picture takes a moment the first time */
  if(b.dataset.act=='ext'&&able())Skin.behind(innerWidth,innerHeight).catch(()=>{});wait()}
 document.addEventListener('pointerover',over);document.addEventListener('pointermove',()=>{if(timer&&now)wait()});
 document.documentElement.addEventListener('pointerleave',()=>{clearTimeout(timer);timer=0;if(now&&!now.far&&!now.drawn){clearTimeout(off);off=setTimeout(close,300)}});
 document.addEventListener('pointerdown',e=>{if(e.target.closest?.('#pk'))return e.preventDefault();clearTimeout(timer);timer=0;const b=e.target.closest?.('#bar .open button');if(b)muted=id(b.dataset.act,b.dataset.v);if(now)close()},true);
 document.addEventListener('keydown',e=>{if(e.key=='Escape'&&now)close()},true);
 document.addEventListener('click',e=>{const p=e.target.closest?.('#pk');if(!p)return;e.stopPropagation();const x=e.target.closest('[data-pkx]'),o=e.target.closest('[data-pk]');x?shut(+x.dataset.pkx):o&&pick(+o.dataset.pk)},true);
 document.addEventListener('auxclick',e=>{const o=e.button==1&&e.target.closest?.('#pk [data-pk]');if(o){e.preventDefault();shut(+o.dataset.pk)}},true);
 /* ---- what was clicked, here or on the helper's card ---- */
 async function pick(i){const n=now,o=n?.l[i];close();if(!o)return;lastUse=Date.now();if(o.x)return Running.front(o.x.id);if(n.far){onlyBg(false);await Running.home()}win(o.w.id)&&focusWin(o.w.id,true)}
 function shut(i){const n=now,o=n?.l[i];if(!o)return;lastUse=Date.now();if(n.far)again=Date.now()+8000;const l=n.l.filter(x=>x!=o);if(l.length)show({...n,l});else close();
  if(o.x)Running.shut(o.x.id);else{closeWin(o.w.id);sync()}}
 /* a button of the taskbar over other programs: i is its number there */
 function far(i){const x=S.peek&&!S.locked&&Edge.at(i);if(!x)return;const l=wins(x.a,x.v);if(l.length)show({k:id(x.a,x.v),a:x.a,v:x.v,l,r:x.r,bar:x.bar,side:x.side,far:true})}
 /* the open windows changed */
 function sync(){if(again>Date.now())Edge.redo();if(!now||now.a!='ext')return;const g=new Set(wins('ext',now.v).map(o=>o.x.id)),l=now.l.filter(o=>g.has(o.x.id));if(!l.length)close();else if(l.length<now.l.length)show({...now,l})}
 return{far,pick,shut,gone,close,sync,get on(){return!!now}}})();
