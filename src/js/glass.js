'use strict';
/* =====================================================================
   GLASS: how see-through windows, the taskbar, Start, menus, messages,
   the lock screen and (when chosen) the icons are.

   S.glass  0 nearly solid - 50 the usual look - 100 fully clear
   S.ilook  color | dark | tint | clear

   Text stays readable: above 50 this code looks at the wallpaper behind
   each piece of glass and makes just that piece denser where it has to
   (--need). A slow computer gets simpler glass by itself (tier).
   ===================================================================== */
const Glass=(()=>{
 const mix=(a,b,k)=>a+(b-a)*k,GW=48,GH=27;
 /* tier 0: everything, 1: less blur and no refraction, 2: no blur at all. Remembered for a week */
 let tier=0,hold=false;{const o=parse(get('dm-glass'));if(o&&[1,2].includes(o.t)&&Date.now()-o.at<6048e5)tier=o.t}
 const keepTier=()=>put('dm-glass',tier?JSON.stringify({t:tier,at:Date.now()}):null);
 const heavy=()=>tier<2;
 /* called when drawing is slow; says whether there was something to make lighter */
 function lighter(){if(hold)return true;if(tier>=2)return false;tier++;keepTier();paint();for(const w of S.wins)if(w.app=='settings')drawBody(w);return true}
 function retry(){tier=0;keepTier();Wall.wake();paint();refresh()}

 /* the density of one kind of glass: base is the usual value at 50 */
 const dens=base=>{const g=S.glass/100;const a=g<=.5?mix(.97,base,g*2):mix(base,.05,(g-.5)*2);return +(tier==2?Math.max(a,Math.min(.94,base+.28)):a).toFixed(3)};
 const blur=()=>{const g=S.glass/100;return tier==2?'none':`blur(${Math.round((tier?.5:1)*mix(34,18,clamp((g-.5)*2,0,1)))}px) saturate(${Math.round(mix(190,150,clamp((g-.5)*2,0,1)))}%)`};

 /* values for paint() in js/look.js. T: base colors [r,g,b,alpha] of windows, taskbar and menus */
 let last={};
 function vars(T,l,ink,mute){last={T,l,ink,mute};const V={};for(const k in T){const[r,g,b,a]=T[k];V[k+'t']=`${r} ${g} ${b}`;V[k+'a']=dens(a);last[k]=a}
  V.glass=blur();const s=clamp((S.glass-50)/50,0,1);
  V.edge=`inset 0 0 0 1px var(--rim),inset 0 1px 0 var(--rim)`+(s?`,inset 1.5px 1.5px 2px -1px rgb(255 255 255/${(l?.9:.6)*s}),inset -1.5px -1.5px 2px -1px rgb(255 255 255/${(l?.7:.34)*s})`:'');
  /* clear icons */
  V.og=l?'255 255 255':'16 19 30';V.oa=+mix(l?.6:.5,.06,S.glass/100).toFixed(3);V.os=l?'#101728':'#fff';V.ok=l?'#eef1fa':'#1c2233';
  root.dataset.i=S.ilook;root.dataset.tier=tier;lens();soon();return V}

 /* ---- refraction at the edge of clear icons: a small map that bends the picture near the rim ----
    Only Chromium (Chrome, Edge, the Windows app) can bend what is behind an element. */
 const CAN=/Chrome\//.test(navigator.userAgent);let lk='';
 function lens(){const e=document.querySelector('.dico .orb');const on=CAN&&tier==0&&S.ilook=='clear'&&e;if(!on){root.style.setProperty('--lens','');return}
  const n=e.offsetWidth||54,cs=getComputedStyle(e),R=['TopLeft','TopRight','BottomRight','BottomLeft'].map(k=>{const v=cs['border'+k+'Radius'];return Math.min(n/2,/%/.test(v)?n*parseFloat(v)/100:parseFloat(v)||0)}),key=n+R.join();
  root.style.setProperty('--lens','url(#lens) ');if(key==lk)return;lk=key;
  const q=2,m=n*q,c=document.createElement('canvas');c.width=c.height=m;const x=c.getContext('2d'),d=x.createImageData(m,m),h=n/2,band=n*.24;
  /* distance to the edge of the rounded shape, and the way out of it */
  const dist=(X,Y)=>{const r=R[X<0?(Y<0?0:3):(Y<0?1:2)],a=Math.abs(X)-h+r,b=Math.abs(Y)-h+r;return r-Math.min(Math.max(a,b),0)-Math.hypot(Math.max(a,0),Math.max(b,0))};
  for(let j=0;j<m;j++)for(let i=0;i<m;i++){const X=(i+.5)/q-h,Y=(j+.5)/q-h,D=dist(X,Y),k=(j*m+i)*4;let u=0,v=0;if(D<band){const s=Math.max(0,1-Math.max(0,D)/band)**2,gx=dist(X-.5,Y)-dist(X+.5,Y),gy=dist(X,Y-.5)-dist(X,Y+.5),L=Math.hypot(gx,gy)||1;u=-gx/L*s;v=-gy/L*s}
   d.data[k]=128+u*127;d.data[k+1]=128+v*127;d.data[k+2]=128;d.data[k+3]=255}
  x.putImageData(d,0,0);let s=$('lensbox');if(!s){s=document.createElement('div');s.id='lensbox';s.setAttribute('aria-hidden','true');document.body.append(s)}
  s.innerHTML=`<svg width="0" height="0" style="position:absolute"><filter id="lens" filterUnits="userSpaceOnUse" x="0" y="0" width="${n}" height="${n}" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${n}" height="${n}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${Math.round(n*.42)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`}

 /* brightness from a ready table: this runs thousands of times */
 const LIN=Float32Array.from({length:256},(_,v)=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}),lin=v=>LIN[v<0?0:v>255?255:v+.5|0],lum=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
 /* ---- what is behind the glass: a tiny copy of the wallpaper ---- */
 const cv=document.createElement('canvas');cv.width=GW;cv.height=GH;const cx=cv.getContext('2d',{willReadFrequently:true});
 let map=null,img=null,imgOf='';
 function look(){map=null;try{const p=Pics.now;if(p){const k=p.length+p.slice(-40);if(k!=imgOf){imgOf=k;img=null;const i=new Image();i.onload=()=>{if(k!=imgOf)return;/* a small copy is enough here */const c=document.createElement('canvas'),q=Math.min(1,480/i.width);c.width=Math.max(1,Math.round(i.width*q));c.height=Math.max(1,Math.round(i.height*q));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);img=c;soon()};i.src=p}if(!img)return;const s=Math.max(innerWidth/img.width,innerHeight/img.height),a=innerWidth/s,b=innerHeight/s;cx.drawImage(img,(img.width-a)/2,(img.height-b)/2,a,b,0,0,GW,GH)}
   else if(!Wall.copy(cx,GW,GH))return;/* the large clock lies behind windows and Start too, and it is as bright as text */
   const k=document.querySelector('#widget .bigclock')?.getBoundingClientRect();if(k?.width){cx.globalAlpha=.7;cx.fillStyle=root.style.getPropertyValue('--dink');cx.fillRect(k.left/innerWidth*GW,k.top/innerHeight*GH,k.width/innerWidth*GW,k.height/innerHeight*GH);cx.globalAlpha=1}
   map=cx.getImageData(0,0,GW,GH).data}catch(e){map=null}}
 const dimmed=k=>1-(S.dim/100)*k;
 /* brightest and darkest places behind a rectangle, a little wider because the wallpaper moves */
 function behind(r,more=1){if(!map)return null;const x0=clamp(Math.floor(r.left/innerWidth*GW)-more,0,GW-1),x1=clamp(Math.ceil(r.right/innerWidth*GW)+more,x0+1,GW),y0=clamp(Math.floor(r.top/innerHeight*GH)-more,0,GH-1),y1=clamp(Math.ceil(r.bottom/innerHeight*GH)+more,y0+1,GH),L=[],d=dimmed(1);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const k=(y*GW+x)*4,c=[map[k]*d,map[k+1]*d,map[k+2]*d],g=.213*c[0]+.715*c[1]+.072*c[2];L.push(c.map(v=>clamp(g+(v-g)*1.5,0,255)))}
  L.forEach(c=>c.l=lum(c));L.sort((a,b)=>a.l-b.l);return[L[Math.floor(L.length*.03)],L[Math.min(L.length-1,Math.floor(L.length*.995))]]}
 /* the least density that keeps every text color readable on this backdrop */
 function needed(base,texts,back,cap,want){const tl=texts.map(lum),good=a=>{for(const b of back){const y=.2126*lin(b[0]*(1-a)+base[0]*a)+.7152*lin(b[1]*(1-a)+base[1]*a)+.0722*lin(b[2]*(1-a)+base[2]*a);for(const x of tl)if((x>y?(x+.05)/(y+.05):(y+.05)/(x+.05))<want)return false}return true};for(let a=.05;a<cap;a+=.025)if(good(a))return a;return cap}
 /* large glass gets a soft map instead of one value, so only the part over a bright place is denser */
 const nc=document.createElement('canvas');nc.width=GW;nc.height=GH;const nx=nc.getContext('2d'),nd=nx.createImageData(GW,GH),now=new Float32Array(GW*GH),aim=new Float32Array(GW*GH);let drawn='';
 function plot(base,texts){const a0=dens(base[3]),own=Pics.now,cap=own?.92:Math.max(base[3],.8),want=own?5.6:4.8,seen=new Map();if(!map)return false;
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const k=(y*GW+x)*4,w=innerWidth/GW,h=innerHeight/GH,b=behind({left:x*w+1,right:(x+1)*w-1,top:y*h+1,bottom:(y+1)*h-1},own?2:1),id=b.flat().map(v=>v>>3).join();let n=seen.get(id);if(n==null)seen.set(id,n=needed(base,texts,b,cap,want));nd.data[k]=base[0];nd.data[k+1]=base[1];nd.data[k+2]=base[2];aim[y*GW+x]=clamp((n-a0)/(1-a0),0,1)}
  const key=[base,texts,S.glass,S.dim,own&&imgOf].join();if(key!=drawn){drawn=key;now.set(aim)}ink();return true}
 const ink=()=>{for(let i=0;i<now.length;i++)nd.data[i*4+3]=255*now[i];nx.putImageData(nd,0,0)};
 function lay(e,r){let c=e.querySelector(':scope>canvas.gn');if(!c){c=document.createElement('canvas');c.className='gn';c.setAttribute('aria-hidden','true');e.append(c)}const w=Math.max(2,Math.round(r.width/12)),h=Math.max(2,Math.round(r.height/12));if(c.width!=w||c.height!=h){c.width=w;c.height=h}
  const x=c.getContext('2d'),X=GW/innerWidth,Y=GH/innerHeight;x.clearRect(0,0,w,h);x.imageSmoothingQuality='high';x.drawImage(nc,r.left*X,r.top*Y,r.width*X,r.height*Y,0,0,w,h)}
 const BIG='.win:not([hidden]),#widget .card,#wgs .card,.panel:not([hidden]),#sp:not([hidden])',bare=()=>document.querySelectorAll('canvas.gn').forEach(c=>c.remove());
 const KIND=[['.toast','card'],['#bar','dock'],['#lock:not([hidden]) .ul,#lock:not([hidden]) input','dock'],['#menu:not([hidden])','pop'],['#dlg[open]','pop']];
 /* soon(true): only something moved, the wallpaper copy is still good */
 let wait=0,again=false,plotted=false;const soon=moved=>{if(moved!==true)again=true;if(!wait)wait=requestAnimationFrame(()=>{wait=0;const f=again;again=false;fit(f)})};
 const write=(e,v)=>{const s=v?v.toFixed(3):'';if((e.style.getPropertyValue('--need')||'')!=s)s?e.style.setProperty('--need',s):e.style.removeProperty('--need')};
 /* The wallpaper moves all the time, so the density follows it in small steps. Setting it at once made the glass flicker. */
 const goal=new Map();let gt=0;
 const setNeed=(e,v,slow)=>{const c=parseFloat(e.style.getPropertyValue('--need'));if(!slow||!v||!c){goal.delete(e);return write(e,v)}if(Math.abs(c-v)<.002)goal.delete(e);else goal.set(e,{c,v})};
 const glide=()=>{if(!gt)gt=setTimeout(step,50)};
 function step(){gt=0;if(document.hidden){now.set(aim);ink();for(const[e,g]of goal)write(e,g.v);goal.clear();return}let far=0;for(let i=0;i<now.length;i++){const d=aim[i]-now[i];now[i]+=d*.07;far=Math.max(far,Math.abs(d))}
  if(far>.004&&S.glass>50){ink();document.querySelectorAll(BIG).forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&e.querySelector(':scope>canvas.gn'))lay(e,r)})}
  for(const[e,g]of goal){if(!e.isConnected||Math.abs(g.c-g.v)<.002){goal.delete(e);continue}g.c+=(g.v-g.c)*.07;write(e,g.c)}if(far>.004&&S.glass>50||goal.size)glide()}
 /* in Moon valley the cards of the desktop are made of the glass of the dock. It is thinner, so it is measured at any setting */
 const CARDS='#widget .card:not([data-col]),#wgs .card:not([data-col])',thin=()=>S.style=='moon'||S.style=='desert',cards=(texts,slow)=>document.querySelectorAll(CARDS).forEach(e=>{const r=e.getBoundingClientRect();if(!r.width)return;e.querySelector(':scope>canvas.gn')?.remove();const b=behind(r);setNeed(e,b?needed(last.T.dock,texts,b,.82,4.6):.82,slow)});
 const enough=(base,texts,b,e)=>{let v=needed(base,texts,b,Math.max(base[3],.8),4.9);if(e.id=='bar'){const c=getComputedStyle(e.querySelector('.go')).color.match(/[\d.]+/g)?.map(Number);if(c)v=Math.max(v,needed(base,[c],b,.85,3.8))}return v};
 /* the density a piece of glass (kind k of T) needs at a place where it is only drawn as a picture */
 function need(k,e,r=e.getBoundingClientRect()){const T=last.T;if(!T||S.glass<=50)return 0;look();const b=behind(r);return(b?enough(T[k],[last.ink,last.mute],b,e):T[k][3]).toFixed(3)}
 let looked='';const texts0=()=>[last.ink,last.mute,Looks.wall()];
 function fit(fresh=true){const T=last.T;if(!T)return;const clearer=S.glass>50,icons=S.ilook=='clear';if(!clearer&&!icons){const m=thin();document.querySelectorAll('[style*="--need"]').forEach(e=>m&&e.matches(CARDS)||setNeed(e,0));if(m){if(fresh||!map)look();cards([last.ink,last.mute])}document.querySelector('.gwin')?.style.setProperty('--gneed',0);bare();return}
  if(fresh||!map)look();const key=[S.glass,S.ilook,S.dim,Pics.now&&imgOf,texts0()].join(),same=key==looked;looked=key;
  const texts=[last.ink,last.mute],all=[...texts,last.l?[179,38,30]:[255,180,168]];
  if(!clearer)bare();else{const ok=fresh||!plotted?plotted=plot(T.card,all):true;document.querySelectorAll(BIG).forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||thin()&&e.matches(CARDS))return;setNeed(e,ok?0:T.card[3]);if(ok)lay(e,r)})}
  if(thin())cards(texts,same);
  for(const[q,k]of KIND)document.querySelectorAll(q).forEach(e=>{if(!clearer)return setNeed(e,0);const r=e.getBoundingClientRect();if(!r.width)return;let b=behind(r),base=T[k];if(!b)return setNeed(e,base[3]);if(e.id=='dlg')b=b.map(c=>c.map(v=>v*.6));
   setNeed(e,enough(base,texts,b,e),same)});
  /* the sample in Settings stands for the same place on the whole wallpaper */
  const g=document.querySelector('.gwin');if(g){const w=innerWidth,h=innerHeight,b=clearer&&behind({left:w*.12,right:w*.88,top:h*.14,bottom:h*.42});g.style.setProperty('--gneed',b?needed(T.card,texts,b,Math.max(T.card[3],.8),4.9).toFixed(3):0)}
  document.querySelectorAll('.dico .orb').forEach(e=>{if(!icons)return setNeed(e,0);const b=behind(e.getBoundingClientRect(),0),base=last.l?[255,255,255]:[16,19,30];setNeed(e,b?needed(base,[last.l?[16,23,40]:[255,255,255]],b,.75,3.6):.6,same)});if(clearer||icons)glide()}
 setInterval(()=>{if(!document.hidden&&S.motion&&!Pics.now&&Wall.moving&&(S.glass>50||S.ilook=='clear'))Wall.glance(GW,GH,()=>soon())},1500);

 /* dragging over glass is the heaviest moment, so it is timed too */
 let n=0,sum=0,prev=0;function timed(ms){if(prev&&ms-prev<1000){sum+=ms-prev;n++}prev=ms;if(n>=45){if(sum/n>45)lighter();n=sum=0}if(document.body.className.includes('drag-'))requestAnimationFrame(timed);else prev=0}
 const watch=()=>{prev=0;requestAnimationFrame(timed)};
 return{vars,soon,need,lighter,retry,watch,get tier(){return tier},hold(v){hold=v;if(v){tier=0}},set(v){tier=v;keepTier();paint()}}
})();

/* ---- the rows in Settings ---- */
const LOOKS=[['color','Colored'],['dark','Dark'],['tint','Tinted'],['clear','Clear glass']];
const wallImg=()=>S.usePic&&pic?`url("${pic}")`:Wall.thumb(Looks.wall(),isLight());
const lookRow=()=>`<div class="prev looks">${LOOKS.map(([k,n])=>`<button data-act="ilook" data-v="${k}" aria-pressed="${k==S.ilook}"><i style="background-image:${esc(wallImg())}">${['folder','cal','music'].map(i=>orb(i).replace('class="orb"',`class="orb" data-l="${k}"`)).join('')}</i>${t(n)}</button>`).join('')}</div>`;
const glassRow=()=>`<div class="gset"><div class="gprev" style="background-image:${esc(wallImg())}" aria-hidden="true"><div class="gwin"><b>${t('Preview')}</b><span class="mute small">${t('Text stays readable')}</span></div><div class="gbar">${['folder','cal','note','calc'].map(i=>orb(i)).join('')}</div></div><div class="col"><input type="range" data-glass min="0" max="100" value="${S.glass}" aria-label="${t('Glass transparency')}"><div class="row small mute"><span>${t('Nearly solid')}</span><span class="grow"></span><span>${t('Fully clear')}</span></div>${S.glass==50?'':`<div><button data-act="glass0">${ic('undo')}${t('Usual glass')}</button></div>`}${Glass.tier?`<p class="mute small">${t('This computer was slow, so simpler glass is in use.')}</p><div><button data-act="glassfull">${t('Try the full glass again')}</button></div>`:''}</div></div>`;
