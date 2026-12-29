'use strict';
/* =====================================================================
   Switch: the window switcher, as Alt+Tab in Windows.

   Shows the windows of this desktop and, in the Windows app, the open
   windows of Windows programs, the last used first. It stays while the
   key it was opened with (Alt) is held; letting go opens the chosen one.
   A short press shows nothing and goes straight to the window before.
   In the Windows app the shortcut works from every program ('far'):
   js/running.js then says when it was pressed and when Ctrl was let go.
   ===================================================================== */
const Switch=(()=>{
 let list=[],at=0,box=null,held='',base='',timer=0,used=[],back=null,from='',over=false;
 /* who was in front, the latest first */
 const touch=k=>{if(used[0]==k)return;used=[k,...used.filter(x=>x!=k)].slice(0,80)};
 const rank=k=>{const i=used.indexOf(k);return i<0?999:i};
 function all(){const own=[...S.wins].sort((a,b)=>b.z-a.z).map(w=>({k:'w:'+w.id,w,i:W[w.app].i,n:wtitle(w),s:t('This desktop'),min:w.min}));
  const ext=Running.groups().flatMap(g=>g.w.map(x=>({k:'x:'+x.id,x,i:g.i,n:x.title||g.n,s:g.n,min:x.min})));
  const l=[...own,...ext].sort((a,b)=>rank(a.k)-rank(b.k)||a.min-b.min);
  /* the desktop itself comes last, when something covers it */
  return from||S.wins.some(w=>!w.min)?[...l,{k:'desk',i:'desk',n:t('Show desktop'),s:''}]:l}
 /* a small copy of a window of this desktop */
 function small(o,to){const e=o.w&&els.get(o.w.id);if(!e||o.min||!e.offsetWidth)return;const c=e.cloneNode(true),k=Math.min(to.clientWidth/e.offsetWidth,to.clientHeight/e.offsetHeight);
  c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));c.querySelectorAll('.rz').forEach(x=>x.remove());const a=e.querySelectorAll('input,textarea,select'),b=c.querySelectorAll('input,textarea,select');a.forEach((x,i)=>{if(b[i]&&x.type!='file'&&x.type!='password')b[i].value=x.value});
  c.removeAttribute('data-win');c.className='win tswc';c.style.cssText=`width:${e.offsetWidth}px;height:${e.offsetHeight}px;transform:scale(${k});left:${(to.clientWidth-e.offsetWidth*k)/2}px;top:${(to.clientHeight-e.offsetHeight*k)/2}px`;to.textContent='';to.append(c)}
 function draw(){if(box||!list.length)return;box=document.createElement('div');box.id='swi';box.className='card';box.setAttribute('role','listbox');box.setAttribute('aria-label',t('Switch window'));box.tabIndex=-1;
  box.innerHTML=`<div class="tswl">${list.map((o,i)=>`<div class="tswo" role="option" id="sw${i}" data-swi="${i}"><div class="tswp" inert>${orb(o.i,'',o.x?o.s:'')}</div><div class="tswn">${orb(o.i,'',o.x?o.s:'')}<span class="cut">${esc(o.n)}</span></div></div>`).join('')}</div>`;
  document.body.append(box);box.querySelectorAll('.tswp').forEach((e,i)=>small(list[i],e));back=document.activeElement;if($('dlg').open||$('ring').open){box.popover='manual';box.showPopover()}else box.focus({preventScroll:true});mark();anim(box,[{opacity:0},{opacity:1}],110)}
 function mark(){if(over)return void Running.boxAt(at);if(!box)return;box.querySelectorAll('.tswo').forEach((e,i)=>e.setAttribute('aria-selected',i==at));box.setAttribute('aria-activedescendant','sw'+at);$('sw'+at)?.scrollIntoView({block:'nearest',inline:'nearest'})}
 function step(d){if(!list.length)return;at=(at+d+list.length)%list.length;mark()}
 /* mod: the key that keeps it open, 'altKey' or 'ctrlKey'; 'far' when Windows tells it, f is then the program in front */
 function open(d,mod,code,f=''){if(held)return step(d);const far=mod=='far';if(far)lastUse=Date.now();if(S.locked||!far&&($('dlg').open||$('ring').open))return;from=f;if(f)touch('x:'+f);else onlyBg(false);closePanels();closeMenu();list=all();if(!list.length)return say(t('No window is open.'));
  held=mod;base=code;const here=f?'x:'+f:active?'w:'+active:'';let end=list.length-(list.length>1&&list.at(-1).k=='desk'?2:1);if(!end&&list[0].k==here)end=list.length-1;at=list[0].k==here?(d<0?end:Math.min(1,list.length-1)):d<0?end:0;if(!far)timer=setTimeout(draw,130)}
 /* held for a moment. Over another program the helper draws the list; if it can't, this window comes to the front */
 async function show(){if(held!='far'||box||over)return;if(!from){onlyBg(false);return draw()}
  over=true;const me=list,ok=await Running.box(at,look(),list.map(o=>({h:o.x&&!o.min?o.x.id:0,n:o.n,p:sign(o)})));if(ok||held!='far'||list!=me)return;
  over=false;onlyBg(false);await Running.home();if(held=='far'&&!box)draw()}
 /* a color of the page as one number, and the round sign of a row as a picture */
 const cv=document.createElement('canvas'),signs=new Map();
 function rgb(v,under){cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});for(const c of[under,v])if(c){x.fillStyle=c;x.fillRect(0,0,1,1)}const[r,g,b]=x.getImageData(0,0,1,1).data;return r<<16|g<<8|b}
 const real=(v,p='color')=>{const e=document.createElement('i');e.style[p]=v;$('os').append(e);const r=getComputedStyle(e)[p];e.remove();return r};
 function look(){const bg=real('var(--solid)');return[rgb(bg,'#101420'),rgb(real('var(--ink)'),bg),rgb(real('var(--accent)'),bg),rgb(real('var(--tile)'),bg)]}
 /* a line picture of the page (an svg path) in one color */
 function line(d,ink){const k='l'+ink+d;if(signs.has(k))return signs.get(k);cv.width=cv.height=96;const x=cv.getContext('2d');x.translate(16,16);x.scale(2.667,2.667);x.strokeStyle='#'+ink.toString(16).padStart(6,'0');x.lineWidth=1.8;x.lineCap=x.lineJoin='round';x.stroke(new Path2D(d));const u=cv.toDataURL('image/png').split(',')[1];signs.set(k,u);return u}
 function sign(o){const name=o.x?o.s:'',i=HUES[o.i]?o.i:'app',c=name?tone(i,name):i,bg=real(`var(--i-${c})`),k=[i,name,bg].join('|');if(signs.has(k))return signs.get(k);
  cv.width=cv.height=96;const x=cv.getContext('2d'),[r,g,b]=(n=>[n>>16,n>>8&255,n&255])(rgb(bg,'#888'));cv.width=cv.height=96;x.fillStyle=`rgb(${r},${g},${b})`;x.beginPath();x.arc(48,48,47,0,7);x.fill();
  const ink=.3*r+.59*g+.11*b>150?'#10131c':'#fff';if(i=='app'&&name){x.fillStyle=ink;x.font='700 50px Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText((name.match(/[\p{L}\p{N}]/u)||['?'])[0].toLocaleUpperCase(),48,51)}
  else{x.translate(21,21);x.scale(2.25,2.25);x.strokeStyle=ink;x.lineWidth=1.9;x.lineCap=x.lineJoin='round';x.stroke(new Path2D(I[i]||I.app))}
  const u=cv.toDataURL('image/png').split(',')[1];signs.size>200&&signs.clear();signs.set(k,u);return u}
 /* a click on one of the pictures */
 function pick(i){if(held=='far'&&over)go(i)}
 /* Ctrl was let go; gone: nobody can tell any more */
 function end(gone){if(held=='far')gone?close():go()}
 /* back to the program it was opened from */
 function cancel(){const f=from;close();if(f)Running.front(f)}
 function close(){clearTimeout(timer);held=from='';over=false;if(box){box.remove();box=null;if(back?.isConnected)back.focus?.({preventScroll:true})}back=null}
 function go(i=at){const o=list[i],f=from;close();if(!o)return;if(f&&!o.x){onlyBg(false);Running.home()}if(o.w)win(o.w.id)&&focusWin(o.w.id,true);else if(o.x)Running.front(o.x.id);else showDesk()}
 /* true: the key belonged to the switcher */
 function key(e){if(!held)return false;const k=e.key;if(k=='Escape')cancel();else if(k=='Enter'||k==' ')go();else if(e.code==base||k=='Tab')step(e.shiftKey?-1:1);
  else if(k=='ArrowRight'||k=='ArrowLeft')step(k=='ArrowRight'?1:-1);
  else if(k=='ArrowDown'||k=='ArrowUp'){const c=box?.querySelectorAll('.tswo');if(c){const y=c[at].getBoundingClientRect(),d=k=='ArrowDown'?1:-1;let b=-1,m=1e9;c.forEach((q,i)=>{const r=q.getBoundingClientRect(),v=(r.top-y.top)*d;if(v>8&&v*9+Math.abs(r.left-y.left)<m){m=v*9+Math.abs(r.left-y.left);b=i}});if(b>=0){at=b;mark()}}}
  e.preventDefault();return true}
 document.addEventListener('keyup',e=>{if(held&&held!='far'&&!e[held]){e.preventDefault();e.stopPropagation();go()}},true);
 window.addEventListener('blur',()=>{if(held&&held!='far')close()});
 document.addEventListener('pointerdown',e=>{if(!box)return;const o=e.target.closest?.('[data-swi]');e.preventDefault();e.stopPropagation();o?go(+o.dataset.swi):cancel()},true);
 document.addEventListener('pointermove',e=>{const o=box&&(e.movementX||e.movementY)&&e.target.closest?.('[data-swi]');if(o&&+o.dataset.swi!=at){at=+o.dataset.swi;mark()}});
 return{look,sign,line,last:l=>[...l].sort((a,b)=>rank(a)-rank(b)),open,show,end,pick,key,touch,all,close,get on(){return!!held}}})();
