'use strict';
/* =====================================================================
   LOOKS: a wallpaper that changes by itself, and saved looks.

   S.wauto  off, time or wx (weather)
   S.wtm    the wallpaper of each part of the day    S.wwx  of each kind of weather
   S.mode   may be 'sun': light from morning on, dark from evening on
   S.looks  saved looks {id,n,s}; s holds the settings listed in LOOK (js/data.js)

   The parts of the day follow the sun where a city is chosen for the
   weather, otherwise fixed hours. S.wall stays what the user chose last
   and is used while the weather is not known.
   ===================================================================== */
const Looks=(()=>{
 const TIME=[['m','Morning'],['d','Daytime'],['e','Evening'],['n','Night']],SKYS=[['clear','Clear sky'],['cloud','Cloudy'],['rain','Rain'],['snow','Snow'],['storm','Thunderstorm'],['night','Clear night']];
 /* sunrise and sunset of a day, good to a few minutes; null where the sun stays up or down all day */
 function sun(now,la,lo){const R=Math.PI/180,D0=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()),n=(D0-Date.UTC(now.getFullYear(),0,0))/864e5,b=2*Math.PI*(n-81)/364,eq=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b),de=23.44*R*Math.sin(2*Math.PI*(284+n)/365),
   c=(Math.sin(-.833*R)-Math.sin(la*R)*Math.sin(de))/(Math.cos(la*R)*Math.cos(de));if(Math.abs(c)>1)return null;const h=Math.acos(c)/R*4,noon=720-4*lo-eq;return[D0+(noon-h)*6e4,D0+(noon+h)*6e4]}
 /* a city on the other side of the world has nothing to do with the light outside here */
 const near=(c,now)=>c&&Math.abs(c.lo/15+now.getTimezoneOffset()/60)<4;
 function slot(now=new Date()){const c=S.wcity,s=near(c,now)?sun(now,c.la,c.lo):null,x=+now,H=36e5;if(s){const[r,e]=s;return x<r-.75*H?'n':x<r+2*H?'m':x<e-H?'d':x<e+1.5*H?'e':'n'}const h=now.getHours();return h<6?'n':h<9?'m':h<17?'d':h<21?'e':'n'}
 const sky=()=>{const v=Widgets.sky();if(!v)return'';const k={sun:'clear',part:'clear',fog:'cloud'}[v.k]||v.k;return k=='clear'&&!v.day?'night':k},
  part=()=>S.wauto=='time'?slot():S.wauto=='wx'?sky():'';
 const wall=()=>(S.wauto=='time'?S.wtm:S.wauto=='wx'?S.wwx:{})[part()]||S.wall;

 /* ---- looks whether it is time for another picture ---- */
 let was='';const state=()=>[wall(),isLight(),S.wauto,part()].join();
 function check(){const s=state();if(s==was)return;const first=!was;was=s;if(first)return;paint();drawDesk();S.wins.filter(w=>w.app=='settings').forEach(drawBody)}
 setInterval(()=>{if(!document.hidden&&!D&&!$('dlg').open)calm(check)},4000);document.addEventListener('visibilitychange',()=>document.hidden||check());

 /* ---- in Settings ---- */
 const byTime=()=>{const c=S.wcity;return near(c,new Date())?t('Follows sunrise and sunset in {n}.',{n:c.n}):t('Morning from 6, daytime from 9, evening from 17, night from 21 o’clock.')};
 function autoRow(){const m=S.wauto,l=m=='time'?TIME:SKYS,o=m=='time'?S.wtm:S.wwx,now=part(),light=k=>S.mode=='sun'?m=='time'?/[md]/.test(k):k!='night'&&isLight():isLight();
  return`<div class="seg" role="group" aria-label="${t('Background that changes by itself')}">${[['off','Off'],['time','By time of day'],['wx','By weather']].map(([v,n])=>`<button data-act="lkauto" data-v="${v}" aria-pressed="${v==m}">${t(n)}</button>`).join('')}</div>`+(m=='off'?'':`<p class="mute small">${m=='time'?byTime():now?t('Now: {n}. Click a picture to choose another one.',{n:t(l.find(x=>x[0]==now)[1])}):S.wcity?t('The weather is not known yet. Until then your own background stays.'):t('Choose your city first, so it knows the weather.')}${m=='time'?' '+t('Click a picture to choose another one.'):''}</p>${m=='wx'&&!S.wcity&&!now?`<div><button data-act="wgcity">${ic('globe')}${t('Choose your city')}</button></div>`:''}<div class="prev lks">${l.map(([k,n])=>`<button data-act="lkslot" data-v="${k}" aria-pressed="${k==now}"><i style="background-image:${esc(Wall.thumb(o[k],light(k)))}">${k==now?`<em>${t('Now')}</em>`:''}</i><span><b>${t(n)}</b><small class="mute">${t(WALLS[o[k]].n)}</small></span></button>`).join('')}</div>`)}
 function slotMenu(e){const m=S.wauto,k=e.dataset.v,o=m=='time'?S.wtm:S.wwx,r=e.getBoundingClientRect();menu(r.left,r.top+r.height*.5,OPT.wall.map(w=>({n:t(WALLS[w].n),on:o[k]==w,f(){o[k]=w;save();paint();refresh()}})))}
 /* a background chosen by hand ends the changing; that can be taken back */
 function stop(){if(S.wauto=='off')return;const m=S.wauto,w=S.wall,p=S.usePic;S.wauto='off';setTimeout(()=>say(t('The background no longer changes by itself'),()=>{S.wauto=m;S.wall=w;S.usePic=p;paint();upd()}))}

 /* ---- saved looks ---- */
 const copy_=x=>JSON.parse(JSON.stringify(x)),now_=()=>copy_(Object.fromEntries(LOOK.map(k=>[k,S[k]]))),same=l=>LOOK.every(k=>!(k in l.s)||J_(l.s[k])==J_(S[k]));
 const put_=s=>{Object.assign(S,copy_(s));if(!pic)S.usePic=false;for(const k of['style','wall'])if(!OPT[k].includes(S[k]))S[k]='drops';paint();upd()};
 function use(id){const l=find('looks',id),b=now_();if(!l||same(l))return;put_(l.s);say(t('Look: {n}',{n:l.n}),()=>put_(b))}
 const free=()=>{for(let i=S.looks.length+1;;i++){const n=t('Look {n}',{n:i});if(!S.looks.some(l=>l.n==n))return n}};
 const name=(title,v,ok)=>ask({title,ok:t('Save'),fields:[{k:'n',label:t('Name'),v}],save:x=>{const n=x.n.trim().slice(0,40);if(!n)return t('Give it a name.');ok(n)}});
 function add(){if(S.looks.length>=24)return say(t('There is room for 24 looks. Delete one first.'));name(t('Save the current look'),free(),n=>{S.looks.push({id:uid(),n,s:now_()});form.after=()=>say(t('Saved: {n}',{n}))})}
 const items=l=>[{n:t('Use'),i:'check',dis:same(l),f:()=>use(l.id)},{n:t('Replace with the current look'),i:'save',dis:same(l),f(){const b=l.s;l.s=now_();upd();say(t('Saved: {n}',{n:l.n}),()=>{l.s=b;upd()})}},{n:t('Rename'),i:'edit',f:()=>name(t('Rename'),l.n,n=>{l.n=n})},'-',{n:t('Delete'),i:'trash',f(){const b=S.looks;S.looks=b.filter(x=>x!=l);upd();say(t('“{n}” was deleted',{n:l.n}),()=>{S.looks=b;upd()})}}];
 const shot=l=>{const s=l.s,li=s.mode=='light'||s.mode=='auto'&&sysLight.matches||s.mode=='sun'&&/[md]/.test(slot()),w=s.wauto=='time'?s.wtm?.[slot()]:s.wauto=='wx'&&s.wwx?.[sky()]||s.wall;return s.usePic&&pic?`url("${pic}")`:Wall.thumb(OPT.wall.includes(w)?w:'drops',li)};
 const row=()=>`${S.looks.length?`<div class="prev lks">${S.looks.map(l=>`<div class="lk" data-lk="${l.id}"><button data-act="lkuse" data-v="${l.id}" aria-pressed="${same(l)}"><i style="background-image:${esc(shot(l))}"><b class="${!l.s.usePic&&WALLS[l.s.wall]?.pic?'pw':''}" style="font:${STYLES[l.s.style]||STYLES.drops}">10:09</b></i><span class="cut">${esc(l.n)}</span></button><button class="ic" data-act="lkmenu" data-v="${l.id}" aria-label="${esc(t('More: {n}',{n:l.n}))}">${ic('dots')}</button></div>`).join('')}</div>`:''}<div><button data-act="lkadd">${ic('save')}${t('Save the current look')}</button></div>`;
 /* from the menu of the desktop */
 const list=(x,y)=>menu(x,y,[...S.looks.map(l=>({n:l.n,on:same(l),f:()=>use(l.id)})),...(S.looks.length?['-']:[]),{n:t('Save the current look'),i:'save',f:add},{n:t('All looks'),i:'tune',f(){openWin('settings',{cat:'look'})}}]);
 const acts={lkauto(e){const v=e.dataset.v;if(v!='off')S.usePic=false;S.wauto=v;paint();upd()},lkslot:slotMenu,lkadd:add,lkuse:e=>use(e.dataset.v),lkmenu(e){const r=e.getBoundingClientRect(),l=find('looks',e.dataset.v);if(l)menu(r.left,r.bottom+4,items(l))}};
 return{wall,slot,sun,stop,autoRow,row,list,acts,menuOf:id=>{const l=find('looks',id);return l?items(l):null}}
})();
