'use strict';
/* =====================================================================
   Edge: this taskbar over other programs (Windows app only).

   While another program is in front, the helper of js/running.js keeps a thin,
   invisible strip over the edge where this taskbar is set to be, and one over
   the edge where the taskbar of Windows hides, so that one stays away.
   The mouse on the first strip asks for the taskbar (show); it gets pictures of #bar as it would look at that edge
   (js/skin.js), slides them in, and tells which button was clicked (hit).
   Nothing of Windows is hidden or changed.
   ===================================================================== */
const Edge=(()=>{
 const PAD=26,SIDE=['','bottom','top','left','right'];let keys=[],last=0,shown=1,barAt=null;
 /* a copy of the taskbar at one side of the screen, taken apart: the bar itself, and each icon with its place */
 function parts(at){const b=$('bar').cloneNode(true),near=new Set(Running.groups().filter(g=>g.w.some(w=>w.id==Running.fg)).map(g=>g.key));
  b.querySelectorAll('[aria-pressed],.run button').forEach(e=>{if(e.dataset.act!='spot')e.setAttribute('aria-pressed',e.dataset.act=='ext'&&near.has(e.dataset.v))});b.style.removeProperty('--need');
  return Skin.stage(b,()=>{const need=Glass.need('dock',b);if(need)b.style.setProperty('--need',need);const R=b.getBoundingClientRect(),l=[],top=[],skip=new Set(),own=S.style!='drops';
   for(const e of b.querySelectorAll('button')){const r=e.getBoundingClientRect(),o=e.closest('.open')?.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!r.width||o&&(x<o.left||x>o.right||y<o.top||y>o.bottom))continue;
    const orb=e.querySelector('.orb'),m=orb||e.matches('.ic')&&e.querySelector('svg'),a=e.dataset.act,v=e.dataset.v||'',g=a=='ext'&&Running.groups().find(g=>g.key==v),bz=1+clamp(7/Math.max(r.width,r.height),.012,.13);
    if(m)skip.add(m);/* the small mark under it lies over the icon while that grows */if(orb&&o){top.push(Skin.read(e,skip));skip.add(e)}l.push({a,v,n:g&&g.w.length==1?g.w[0].title:e.getAttribute('aria-label')||'',r,m:m&&Skin.read(m),z:S.motion&&S.bub?orb?1.13:bz:orb&&S.motion?1.06:1,t:own&&!o&&!e.matches('.sd')?Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius)*(/%/.test(getComputedStyle(e).borderTopLeftRadius)?r.width/100:1)||0,r.width/2,r.height/2):-1})}
   /* where the wallpaper shows through: the bar, or in some styles each part of it */
   const holes=[],hole=e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();if(r.width&&(c.backdropFilter!='none'||!/rgba\(0, 0, 0, 0\)/.test(c.backgroundColor)))holes.push([r.left-R.left,r.top-R.top,r.width,r.height,['TopLeft','TopRight','BottomRight','BottomLeft'].map(k=>{const v=c['border'+k+'Radius'];return Math.min(r.width/2,r.height/2,parseFloat(v)*(/%/.test(v)?r.width/100:1)||0)})]);else if(e==b)[...b.children].forEach(hole)};hole(b);
   return{bar:Skin.read(b,skip),top,R,l,holes,tile:Skin.argb(getComputedStyle(b).getPropertyValue('--tile'))}},SIDE[at])}
 /* open: this window shows at that edge as well, so its own taskbar is enough. If that one hides itself, it comes up
    and stays while the mouse is at the edge (the helper asks again and again) or on it */
 let until=0,tick=0;function peek(){if(!S.hide)return;until=Date.now()+900;$('os').classList.add('peek');tick||=setInterval(()=>{if(!$('start').hidden||!$('center').hidden)return;if($('bar').matches(':hover'))until=Date.now()+300;else if(Date.now()>until){clearInterval(tick);tick=0;$('os').classList.remove('peek')}},80)}
 async function show(at=1,ahead,open,redo){if(open&&!S.locked&&!Game.play&&!onlyOn())return peek();if(S.locked||Game.play||!ahead&&!redo&&Date.now()-last<300)return;if(!ahead){last=Date.now();shown=at;drawBar()}const W=screen.width,H=screen.height,k=Skin.k,p=parts(SIDE[at]?at:1),w=await Skin.behind(W,H),{R}=p;
  const under=g=>{for(const[x,y,a,b,r]of p.holes){g.save();g.beginPath();g.roundRect(x+.5,y+.5,a-1,b-1,r);g.clip();g.drawImage(w.c,(R.left+x)*w.k,(R.top+y)*w.k,a*w.k,b*w.k,x,y,a,b);g.restore()}};
  const[base,pics,tops]=await Promise.all([Skin.draw(p.bar,k,PAD,under),...[p.l.map(x=>x.m),p.top].map(l=>Promise.all(l.map(x=>x&&Skin.draw(x,2*k,l==p.top?0:14))))]);if(ahead)return;keys=p.l;barAt=R;const q=v=>Math.round(v*k),X=v=>q(v-R.left+PAD),Y=v=>q(v-R.top+PAD);
  await Running.bar([q(W),q(R.left-PAD),q(R.top-PAD),base.w,base.h,q(PAD),p.tile,base.d,...(redo?[1]:[])],[...p.l.map((x,i)=>[x.n,X(x.r.left),Y(x.r.top),q(x.r.width),q(x.r.height),q(x.t),Math.round(x.z*1000),...(x.m?[2*X(x.m.x-14),2*Y(x.m.y-14),pics[i].w,pics[i].h,pics[i].d]:[0,0,0,0,''])]),...p.top.map((x,i)=>['',0,0,0,0,-1,1000,2*X(x.x),2*Y(x.y),tops[i].w,tops[i].h,tops[i].d])])}
 async function hit(i){lastUse=Date.now();const x=keys[i];
  if(x?.a=='ext'){const g=Running.groups().find(g=>g.key==x.v);if(!g)return;const ids=Switch.last(g.w.map(w=>'x:'+w.id)).map(k=>k.slice(2)),at=ids.indexOf(Running.fg);
   if(at<0)return Running.front(ids[0]);return ids.length==1?Running.small(ids[0]):Running.front(ids.at(-1))}
  onlyBg(false);closePanels();await Running.home();if(!x)return;if(x.a=='task')return win(x.v)&&focusWin(x.v,true);if(x.a=='spot'&&!$('sp').hidden)return;
  [...$('bar').querySelectorAll(`[data-act="${x.a}"]`)].find(e=>(e.dataset.v||'')==x.v)?.click()}
 /* another program came to the front: draw everything once, so it is there at once when asked for */
 window.addEventListener('blur',()=>setTimeout(()=>{if(S.edgebar&&Running.state=='on'&&!document.hasFocus())show(Math.max(1,SIDE.indexOf(side())),true).catch(()=>{})},700));
 /* for js/peek.js: the button with the number i, and the same taskbar once more after a window was closed */
 return{show,hit,at:i=>keys[i]&&{...keys[i],bar:barAt,side:SIDE[shown]||'bottom'},redo:()=>show(shown,false,false,true).catch(()=>{})}})();
