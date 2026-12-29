'use strict';
/* Colors, light and dark mode, and the wallpaper. */
const root=document.documentElement,sysLight=matchMedia('(prefers-color-scheme: light)');
const isLight=()=>S.mode=='light'||S.mode=='sun'&&/[md]/.test(Looks.slot())||S.mode=='auto'&&(root.dataset.theme?root.dataset.theme=='light':sysLight.matches);
/* the main hue of the person's own picture, so the accent can match that too */
let picHue=222,picHues=[222],picKey='';
async function readPic(){const k=pic.length+pic.slice(-40);if(k==picKey)return;picKey=k;try{const i=new Image();i.src=pic;await i.decode();const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(i,0,0,24,24);const d=x.getImageData(0,0,24,24).data;let a=0,b=0,n=0;const B=Array(18).fill(0);
 for(let k=0;k<d.length;k+=4){const[r,g,u]=[d[k],d[k+1],d[k+2]],M=Math.max(r,g,u),m=Math.min(r,g,u),s=M-m;if(s<18)continue;const h=(M==r?(g-u)/s:M==g?2+(u-r)/s:4+(r-g)/s)*Math.PI/3;a+=Math.cos(h)*s;b+=Math.sin(h)*s;n+=s;B[Math.floor(((h*180/Math.PI)+360)%360/20)]+=s}
 {const t=B.map((v,i)=>[v,i*20+10]).filter(x=>x[0]>n*.09).sort((x,y)=>y[0]-x[0]).slice(0,4).map(x=>x[1]);picHues=n>2500&&t.length?t:[222]}
 picHue=n>2500?(Math.round(Math.atan2(b,a)*180/Math.PI)+360)%360:222}catch(e){picHue=222;picHues=[222]}paint()}
/* Icon colors. Every icon has a color of its own (HUES), which is moved to the nearest color of the wallpaper,
   so the icons belong to the picture but stay different from each other. White signs stay readable on all of them. */
const rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hsl=([r,g,b])=>{r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,L=(M+m)/2;return[d?((M==r?(g-b)/d:M==g?2+(b-r)/d:4+(r-g)/d)*60+360)%360:0,d?d/(1-Math.abs(2*L-1))*100:0,L*100]};
const toRgb=(h,s,l)=>{s/=100;l/=100;const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]};
const lum=c=>{const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
const apart=(a,b)=>((a-b+540)%360)-180;
function iconColors(hues,main,only){const out={},css=(h,s,l)=>`hsl(${Math.round((h+360)%360)} ${Math.round(s)}% ${Math.round(l)}%)`,con=(a,b)=>{a=lum(a);b=lum(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)},fit=(h,s,l,step,to,k)=>{while(l>8&&l<94&&con(toRgb((h+360)%360,s,l),to)<k)l+=step;return l};
 const near=(h,m)=>{const p=hues.reduce((x,y)=>Math.abs(apart(h,y))<Math.abs(apart(h,x))?y:x,main);return h+clamp(apart(p,h)*.3,-m,m)},W=[255,255,255];
 for(const n of only||Object.keys(HUES)){const[h_,kind,s,g0]=HUES[n],h0=h_??main,h=near(h0,s<20?0:8),g=g0==null?h:near(g0,8);let c,G;
  if(kind=='w'){const l=fit(h,s,s<20?52:62,-1,W,s<20?4.4:3.5);c=[h,s,l];G=[0,0,100]}
  else if(kind=='l'){c=[s<20?main:h,s<20?14:38,s<20?88:95];G=[g,s,fit(g,s,56,-1,toRgb(...c.map((v,i)=>i?v:(v+360)%360)),s<20?5:3.900)]}
  else if(kind=='d'){c=[h,s,h>35&&h<70?60:h>90&&h<180?63:71];G=[h,Math.min(s,70),fit(h,Math.min(s,70),28,-1,toRgb((h+360)%360,c[1],c[2]),5)]}
  else{c=[h,s,17];G=[g,g0==null&&s<40?80:88,fit(g,84,64,1,toRgb((h+360)%360,s,17),6)]}
  out['i-'+n]=css(...c);out['g-'+n]=css(...G);out['h-'+n]=s<20&&kind!='k'?(kind=='w'?css(h,46,50):css(g,6,82)):kind=='w'?css(...c):kind=='d'?css(h,s,50):css(g,Math.max(s,kind=='k'?80:s),52)}
 return out}

/* the colors of one more icon, while the page is already painted */
let iconArgs=null;const dyeOne=n=>{if(iconArgs)for(const[k,v]of Object.entries(iconColors(...iconArgs,[n])))root.style.setProperty('--'+k,v)};
/* Glass is neutral; only the accent takes its hue from the wallpaper. */
let bgKey='',hue_=220;   /* hue_: hue of the accent now */
function paint(){WinApp.screen();const own=S.usePic&&pic;if(own)readPic();const p=Pics.now,l=isLight(),wn=Looks.wall(),w=WALLS[wn],h=S.acc!='auto'?ACC[S.acc]:own?picHue:w.h[l?0:1],x=(s,L,a=1)=>`hsla(${h},${s}%,${L}%,${a})`,onDark=p||!l||S.dim>35;hue_=h;
 const lo=h>35&&h<200;/* as bright as it can be while white letters on it, or it on a pale window, stay readable */const safe=(s,L,back=255)=>{const b=lum([back,back,back]);while(L>12&&(b+.05)/(lum(toRgb(h,s,L))+.05)<4.6)L--;return x(s,L)};
 const V=l?{accent:safe(90,lo?17:40,240),deep:safe(88,lo?27:50),solid:'#f7f8fc',side:'#ffffff59',pane:'#ffffff4d',tile:x(40,25,.08),line:x(40,20,.13),rim:'#ffffffc7',shade:x(60,20,.22),glow:x(90,50,.3),mute:x(24,27),ink:x(35,10),warn:'#b3261e'}
 :{accent:x(100,82),deep:safe(82,lo?30:h>200?56:48),solid:'#1d1f2a',side:'#ffffff0a',pane:'#ffffff0a',tile:'#ffffff1c',line:'#ffffff1f',rim:'#ffffff3d',shade:'#0008',glow:x(100,65,.35),mute:'#c3c8db',ink:'#f7f8fd',warn:'#ffb4a8'};
 V.dink=onDark?'#fff':x(45,12);V.dsh=onDark?'0 1px 2px #0007,0 1px 12px #0005':'0 1px 10px #ffffffa6';V.fs=S.size;V.orb=V.deep;
 {const hs=own?picHues:[...new Set(w.dark.slice(2,5).map(c=>Math.round(hsl(rgbOf(c))[0])))],ic=iconColors(...iconArgs=[hs,own?picHue:w.h[l?0:1]]);Object.assign(V,ic)}
 /* glass: the same colors as always, with the density set by the slider */
 const G=l?{card:p?[247,248,252,.878]:[249,250,255,.69],dock:[255,255,255,.451],pop:[248,249,253,.922]}:{card:p?[20,22,31,.859]:[22,24,36,.659],dock:[18,20,31,.651],pop:[26,28,39,.91]};
 V.ckc=S.ckc=='auto'?V.dink:S.ckc=='accent'?(onDark?x(100,78):x(85,34)):onDark?`hsl(${ACC[S.ckc]} 92% 74%)`:`hsl(${ACC[S.ckc]} 78% 36%)`;V.ckz=S.cksize/100;
 V.tb=x(l?70:45,l?90:17);V.ts=x(l?80:90,l?26:80);
 Object.assign(V,Glass.vars(G,l,l?[17,25,34]:[247,248,253],l?toRgb(h,24,27):[195,200,219]));
 for(const n in V)root.style.setProperty('--'+n,V[n]);
 root.dataset.c=S.style;for(const k of['ckfont','ckw','ckc','cke','ckl','ckp'])root.dataset[k]=S[k];root.className=(S.motion?S.bub?'bub ':'':'still ')+(l?'light':'dark')+(p?' pic':'')+(onDark?' dk':'');root.lang=S.lang;$('dim').style.opacity=S.dim/100;
 if(!p&&Wall.show($('bg'),wn,l,S.motion)){[...$('bg').children].forEach(e=>e.tagName!='CANVAS'&&e.remove());bgKey='wall';return}
 const key=p?'p'+p.length+p.slice(-40):wn+l;if(key==bgKey)return;bgKey=key;
 const d=document.createElement('div');d.style.backgroundImage=p?`url("${p}")`:Wall.css(wn,l);const old=[...$('bg').children];$('bg').append(d);const end=()=>{old.forEach(o=>o.remove());Wall.free()};
 if(!old.length||!S.motion)end();else d.animate([{opacity:0},{opacity:1}],400).onfinish=end}
