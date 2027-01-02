'use strict';
/* =====================================================================
   Skin: parts of this page as pictures (Windows app only).

   The taskbar (js/edge.js) and the switcher (js/switch.js) over other
   programs are drawn by a helper that knows nothing about styles. So it
   gets pictures of the real thing: the same shapes, icons, letters and
   colors, on the same piece of the wallpaper as in this window.

   A part is measured on the page, its boxes and icons are drawn through
   an SVG picture, and the letters by a canvas, which has the page's fonts.
   ===================================================================== */
const Skin=(()=>{
 const BOX='background-color background-image background-position background-size background-repeat background-origin background-clip border-top border-right border-bottom border-left border-top-left-radius border-top-right-radius border-bottom-right-radius border-bottom-left-radius box-shadow filter'.split(' ');
 const INK='fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-opacity stroke-dasharray opacity filter color'.split(' ');
 const css=(cs,l)=>l.map(k=>[k,cs.getPropertyValue(k)]).filter(([k,v])=>v&&(v!='none'||k=='fill')).map(([k,v])=>k+':'+v).join(';');
 let heavy=0;const made=new Map(),NS='http://www.w3.org/2000/svg';
 /* the parts below e as a flat list of boxes, icons and lines of letters. skip: elements that become pictures of their own */
 function read(e,skip){const boxes=[],text=[],R=e.getBoundingClientRect();
  const walk=(n,op,clip)=>{const cs=getComputedStyle(n);if(cs.display=='none'||n!=e&&skip?.has(n))return;const r=n.getBoundingClientRect();if(n!=e)op*=+cs.opacity;if(!op)return;
   const rect={l:r.left-R.left,t:r.top-R.top,w:r.width,h:r.height};
   if(clip&&(rect.l>=clip.r||rect.t>=clip.b||rect.l+rect.w<=clip.l||rect.t+rect.h<=clip.t))return;
   const cut=clip&&(rect.l<clip.l||rect.t<clip.t||rect.l+rect.w>clip.r||rect.t+rect.h>clip.b)?`;clip-path:inset(${[clip.t-rect.t,rect.l+rect.w-clip.r,rect.t+rect.h-clip.b,clip.l-rect.l].map(v=>Math.max(0,v)+'px').join(' ')})`:'';
   const at=q=>`position:absolute;box-sizing:border-box;margin:0;left:${q.l}px;top:${q.t}px;width:${q.w}px;height:${q.h}px;opacity:${op}${cut}`;
   if(n instanceof SVGSVGElement){const c=n.cloneNode(true),a=[n,...n.querySelectorAll('*')],b=[c,...c.querySelectorAll('*')];a.forEach((x,i)=>{for(const k of['class','id','style'])b[i].removeAttribute(k);if(i)b[i].setAttribute('style',css(getComputedStyle(x),INK))});
    c.setAttribute('style',at(rect)+';overflow:visible;'+css(cs,INK.filter(k=>k!='opacity')));n.querySelectorAll('text').forEach(x=>{const s=getComputedStyle(x),k=x.getScreenCTM().a;letters(x.firstChild,s,op*+s.opacity,k,s.fill)});b.forEach(x=>x.nodeName=='text'&&x.remove());boxes.push(c);return}
   const box=(s,q,z)=>{const d=document.createElement('div');d.setAttribute('style',at(q)+';'+css(s,BOX)+(z||''));return d};
   const b=box(cs,rect);if(/rgba\(0, 0, 0, 0\)/.test(cs.backgroundColor)&&cs.backgroundImage=='none'&&cs.boxShadow=='none'&&cs.borderTopStyle=='none'&&cs.borderBottomStyle=='none'){}else boxes.push(b);
   let inner=clip;if(/auto|hidden|scroll|clip/.test(cs.overflowX+cs.overflowY)){const c={l:rect.l,t:rect.t,r:rect.l+rect.w,b:rect.t+rect.h};inner=clip?{l:Math.max(c.l,clip.l),t:Math.max(c.t,clip.t),r:Math.min(c.r,clip.r),b:Math.min(c.b,clip.b)}:c}
   for(const c of n.childNodes)if(c.nodeType==1)walk(c,op,inner);else if(c.nodeType==3)letters(c,cs,op,1,cs.color);
   /* the small mark under a button */
   for(const p of['::before','::after']){const s=getComputedStyle(n,p);if(s.content!='none'&&s.content!='normal'&&s.position=='absolute'&&parseFloat(s.zIndex||0)!=-1)boxes.push(box(s,{l:rect.l+n.clientLeft+parseFloat(s.left)+parseFloat(s.marginLeft),t:rect.t+n.clientTop+parseFloat(s.top)+parseFloat(s.marginTop),w:parseFloat(s.width),h:parseFloat(s.height)}))}};
  const letters=(n,cs,op,k,color)=>{let s=n?.data;if(!s?.trim())return;const g=document.createRange(),font=`${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize)*k}px ${cs.fontFamily}`,put=(s,r,max)=>text.push({s,x:r.left-R.left,y:r.top-R.top,h:r.height,w:r.width,font,color,op,sp:(parseFloat(cs.letterSpacing)||0)*k,max});
   if(cs.textTransform=='uppercase')s=s.toLocaleUpperCase();
   if(/tabular/.test(cs.fontVariantNumeric)){for(let i=0;i<s.length;i++){if(!s[i].trim())continue;g.setStart(n,i);g.setEnd(n,i+1);put(s[i],g.getBoundingClientRect())}return}
   g.selectNodeContents(n);const r=g.getClientRects()[0];if(r)put(s.trim(),r,cs.textOverflow=='ellipsis'?n.parentNode.getBoundingClientRect().right-r.left:0)};
  walk(e,1,null);return{w:R.width,h:R.height,x:R.left,y:R.top,o:+getComputedStyle(e).opacity,boxes,text}}
 const load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
 /* one picture: p from read(), k pixels for each unit of the page, pad room for shadows, back(x) draws below it */
 async function draw(p,k,pad=0,back=null,key='',type='image/png'){const w=Math.ceil((p.w+2*pad)*k),h=Math.ceil((p.h+2*pad)*k),s=document.createElementNS(NS,'svg'),f=document.createElementNS(NS,'foreignObject'),d=document.createElement('div');
  s.setAttribute('width',w);s.setAttribute('height',h);s.setAttribute('viewBox',`0 0 ${w/k} ${h/k}`);f.setAttribute('width','100%');f.setAttribute('height','100%');d.setAttribute('style',`position:absolute;left:${pad}px;top:${pad}px;width:${p.w}px;height:${p.h}px`);d.append(...p.boxes.map(b=>b.cloneNode(true)));f.append(d);s.append(f);
  const x=new XMLSerializer().serializeToString(s),id=x+JSON.stringify(p.text)+p.o+key;if(made.has(id))return made.get(id);
  const job=(async()=>{const i=p.boxes.length?await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(x)):null,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.save();g.scale(k,k);g.translate(pad,pad);back?.(g);g.restore();if(i)g.drawImage(i,0,0,w,h);
   g.scale(k,k);g.translate(pad,pad);for(const l of p.text){g.font=l.font;g.letterSpacing=l.sp+'px';g.fillStyle=l.color;g.globalAlpha=l.op;let s=l.s;if(l.max)while(s.length>1&&g.measureText(s).width>l.max+.5)s=s.replace(/\s*.…?$/u,'…');const m=g.measureText(s),a=m.fontBoundingBoxAscent,b=m.fontBoundingBoxDescent;g.fillText(s,l.x+(s.length==1?(l.w-m.width)/2:0),l.y+(l.h-a-b)/2+a)}
   /* a faded part fades as a whole */
   if(p.o<1){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.fillStyle=`rgb(0 0 0/${p.o})`;g.fillRect(0,0,w,h)}
   return{w,h,d:c.toDataURL(type,.9).split(',')[1]}})();
  if(made.size>240||heavy>6e6){made.clear();heavy=0}made.set(id,job);job.then(r=>heavy+=r.d.length+2*id.length,()=>{});job.catch(()=>made.delete(id));return job}
 /* ---- the wallpaper as seen through the glass, small, for the whole screen ---- */
 const ground=(x,a,b)=>{const p=(WALLS[Looks.wall()]||WALLS.silk)[isLight()?'light':'dark'],q=x.createLinearGradient(0,0,0,b);q.addColorStop(0,p[0]);q.addColorStop(1,p[1]);x.fillStyle=q;x.fillRect(0,0,a,b);const r=x.createRadialGradient(a*.85,b*.95,0,a*.85,b*.95,a*.55);r.addColorStop(0,p[4]);r.addColorStop(1,'transparent');x.fillStyle=r;x.fillRect(0,0,a,b)};
 let wall=null,wkey='',wat=0,img=null,iof='';
 async function behind(W,H){const p=Pics.now,g=getComputedStyle(document.documentElement).getPropertyValue('--glass'),f=/blur\(([\d.]+)px\)/.exec(g),sat=/saturate\([^)]*\)/.exec(g)?.[0]||'',key=[p.length+p.slice(-40),Looks.wall(),isLight(),g,S.dim,W,H].join();
  if(wall&&key==wkey&&(p||Date.now()-wat<4000))return wall;const ik=p.length+p.slice(-40);if(p&&ik!=iof){img=await load(p);iof=ik}else if(!p){img=null;iof=''}
  const k=f?1/3:1,a=Math.round(W*k),b=Math.round(H*k),c=document.createElement('canvas');c.width=a;c.height=b;const x=c.getContext('2d'),src=p?img:Wall.snap(a,b);x.fillStyle=getComputedStyle(document.body).backgroundColor;x.fillRect(0,0,a,b);
  if(!src)ground(x,a,b);
  if(src){const s=Math.max(a/src.width,b/src.height),w=src.width*s,h=src.height*s,put=()=>x.drawImage(src,(a-w)/2,(b-h)/2,w,h);put();if(f){x.filter=`blur(${f[1]*k}px) ${sat}`;put();x.filter='none'}}
  if(S.dim){x.fillStyle=`rgb(0 0 0/${S.dim/100})`;x.fillRect(0,0,a,b)}
  wkey=key;wat=Date.now();img=null;iof='';return wall={c,k}}
 /* the wallpaper sharp, at any size, for another screen (js/twin.js) */
 async function scene(a,b){const p=Pics.now,c=document.createElement('canvas');c.width=a;c.height=b;const x=c.getContext('2d'),src=p?await load(p):Wall.snap(a,b);x.fillStyle=getComputedStyle(document.body).backgroundColor;x.fillRect(0,0,a,b);
  if(src){const s=Math.max(a/src.width,b/src.height);x.imageSmoothingQuality='high';x.drawImage(src,(a-src.width*s)/2,(b-src.height*s)/2,src.width*s,src.height*s)}else ground(x,a,b);
  if(S.dim){x.fillStyle=`rgb(0 0 0/${S.dim/100})`;x.fillRect(0,0,a,b)}return c}
 /* a place outside of everything where a copy can be measured. It is gone before anything is shown */
 function stage(html,f,side='bottom'){const o=document.createElement('div');o.dataset.side=side;o.inert=true;o.style.cssText=`position:fixed;left:0;top:0;width:${screen.width}px;height:${screen.height}px;pointer-events:none;overflow:hidden;contain:strict;z-index:-1`;if(typeof html=='string')o.innerHTML=html;else o.append(html);document.body.append(o);try{return f(o)}finally{o.remove()}}
 /* a color with its own density as one number, for the helper */
 const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true});
 function argb(v){cx.clearRect(0,0,1,1);cx.fillStyle='#000';cx.fillStyle=v;cx.fillRect(0,0,1,1);const[r,g,b,a]=cx.getImageData(0,0,1,1).data;return a<<24|r<<16|g<<8|b}
 return{read,draw,behind,scene,stage,argb,get k(){return devicePixelRatio||1}}})();
