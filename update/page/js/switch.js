'use strict';
/* =====================================================================
   Switch: the window switcher, as Alt+Tab in Windows.

   Shows the windows of this desktop and, in the Windows app, the open
   windows of Windows programs, the last used first. It stays while the
   key it was opened with (Alt) is held; letting go opens the chosen one.
   A short press shows nothing and goes straight to the window before.
   ===================================================================== */
const Switch=(()=>{
 let list=[],at=0,box=null,held='',base='',timer=0,used=[],back=null;
 /* who was in front, the latest first */
 const touch=k=>{if(used[0]==k)return;used=[k,...used.filter(x=>x!=k)].slice(0,80)};
 const rank=k=>{const i=used.indexOf(k);return i<0?999:i};
 function all(){const own=[...S.wins].sort((a,b)=>b.z-a.z).map(w=>({k:'w:'+w.id,w,i:W[w.app].i,n:wtitle(w),s:t('This desktop'),min:w.min}));
  const ext=Running.groups().flatMap(g=>g.w.map(x=>({k:'x:'+x.id,x,i:g.i,n:x.title||g.n,s:g.n,min:x.min})));
  const l=[...own,...ext].sort((a,b)=>rank(a.k)-rank(b.k)||a.min-b.min);
  /* the desktop itself comes last, when something covers it */
  return S.wins.some(w=>!w.min)?[...l,{k:'desk',i:'desk',n:t('Show desktop'),s:''}]:l}
 /* a small copy of a window of this desktop */
 function small(o,to){const e=o.w&&els.get(o.w.id);if(!e||o.min||!e.offsetWidth)return;const c=e.cloneNode(true),k=Math.min(to.clientWidth/e.offsetWidth,to.clientHeight/e.offsetHeight);
  c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));c.querySelectorAll('.rz').forEach(x=>x.remove());const a=e.querySelectorAll('input,textarea,select'),b=c.querySelectorAll('input,textarea,select');a.forEach((x,i)=>{if(b[i]&&x.type!='file'&&x.type!='password')b[i].value=x.value});
  c.removeAttribute('data-win');c.className='win tswc';c.style.cssText=`width:${e.offsetWidth}px;height:${e.offsetHeight}px;transform:scale(${k});left:${(to.clientWidth-e.offsetWidth*k)/2}px;top:${(to.clientHeight-e.offsetHeight*k)/2}px`;to.textContent='';to.append(c)}
 function draw(){if(box||!list.length)return;box=document.createElement('div');box.id='swi';box.className='card';box.setAttribute('role','listbox');box.setAttribute('aria-label',t('Switch window'));box.tabIndex=-1;
  box.innerHTML=`<div class="tswl">${list.map((o,i)=>`<div class="tswo" role="option" id="sw${i}" data-swi="${i}"><div class="tswp" inert>${orb(o.i,'',o.x?o.s:'')}</div><div class="tswn">${orb(o.i,'',o.x?o.s:'')}<span class="cut">${esc(o.n)}</span></div></div>`).join('')}</div>`;
  document.body.append(box);box.querySelectorAll('.tswp').forEach((e,i)=>small(list[i],e));back=document.activeElement;box.focus({preventScroll:true});mark();anim(box,[{opacity:0},{opacity:1}],110)}
 function mark(){if(!box)return;box.querySelectorAll('.tswo').forEach((e,i)=>e.setAttribute('aria-selected',i==at));box.setAttribute('aria-activedescendant','sw'+at);$('sw'+at)?.scrollIntoView({block:'nearest',inline:'nearest'})}
 function step(d){if(!list.length)return;at=(at+d+list.length)%list.length;mark()}
 /* mod: the key that keeps it open, 'altKey' or 'ctrlKey' */
 function open(d,mod,code){if(held)return step(d);if($('dlg').open||S.locked||$('ring').open)return;onlyBg(false);closePanels();closeMenu();list=all();if(!list.length)return say(t('No window is open.'));
  held=mod;base=code;const here=active?'w:'+active:'',end=list.length-(list.length>1&&list.at(-1).k=='desk'?2:1);at=list[0].k==here?(d<0?end:Math.min(1,list.length-1)):d<0?end:0;timer=setTimeout(draw,130)}
 function close(){clearTimeout(timer);held='';if(box){box.remove();box=null;if(back?.isConnected)back.focus?.({preventScroll:true})}back=null}
 function go(i=at){const o=list[i];close();if(!o)return;if(o.w)win(o.w.id)&&focusWin(o.w.id,true);else if(o.x)Running.front(o.x.id);else showDesk()}
 /* true: the key belonged to the switcher */
 function key(e){if(!held)return false;const k=e.key;if(k=='Escape')close();else if(k=='Enter'||k==' ')go();else if(e.code==base||k=='Tab')step(e.shiftKey?-1:1);
  else if(k=='ArrowRight'||k=='ArrowLeft')step(k=='ArrowRight'?1:-1);
  else if(k=='ArrowDown'||k=='ArrowUp'){const c=box?.querySelectorAll('.tswo');if(c){const y=c[at].getBoundingClientRect(),d=k=='ArrowDown'?1:-1;let b=-1,m=1e9;c.forEach((q,i)=>{const r=q.getBoundingClientRect(),v=(r.top-y.top)*d;if(v>8&&v*9+Math.abs(r.left-y.left)<m){m=v*9+Math.abs(r.left-y.left);b=i}});if(b>=0){at=b;mark()}}}
  e.preventDefault();return true}
 document.addEventListener('keyup',e=>{if(held&&!e[held]){e.preventDefault();e.stopPropagation();go()}},true);
 window.addEventListener('blur',()=>{if(held)close()});
 document.addEventListener('pointerdown',e=>{if(!box)return;const o=e.target.closest?.('[data-swi]');e.preventDefault();e.stopPropagation();o?go(+o.dataset.swi):close()},true);
 document.addEventListener('pointermove',e=>{const o=box&&(e.movementX||e.movementY)&&e.target.closest?.('[data-swi]');if(o&&+o.dataset.swi!=at){at=+o.dataset.swi;mark()}});
 return{open,key,touch,all,close,get on(){return!!held}}})();
