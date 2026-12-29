'use strict';
/* =====================================================================
   Bin: the two trash cans in the Trash window, each with its own button.

   One belongs to this desktop (js/files.js), the other is the Recycle Bin of
   Windows with everything deleted on this computer. A browser can't see that
   one and shows a sample. Emptying always asks first.
   ===================================================================== */
const Bin=(()=>{
 const K=PC.kit,demo=()=>!WinApp.on;let st=null,busy='',at=0,was;
 const redraw=()=>calm(()=>{S.wins.filter(w=>w.app=='files'&&w.a.dir=='trash').forEach(drawBody)});
 async function look(force){if(busy||!K.ready())return;const d=demo();if(!force&&st&&was==d&&Date.now()-at<8000)return;busy='look';
  try{st=await K.back().binlook()}catch(e){st={e:K.why(e)}}busy='';at=Date.now();was=d;redraw()}
 const many=n=>n==1?t('1 item'):t('{n} items',{n:n.toLocaleString(locale())});
 /* counts again first, so the question names what is really in there */
 async function empty(){if(busy=='empty')return;if(!K.ready())return openKey('sys:bin');await look(true);if(!st)return;if(st.e)return say(st.e);if(!st.n)return say(t('The Windows Recycle Bin is empty.'));
  ask({title:t('Empty the Windows Recycle Bin?'),note:t('{n} ({z}) will be deleted from this computer. This can’t be undone.',{n:many(st.n),z:K.size(st.z)}),ok:t('Empty trash'),save:()=>{form.after=go}})}
 async function go(){busy='empty';redraw();let bad='';try{await K.back().binempty()}catch(e){bad=K.why(e)}busy='';await look(true);say(bad||(st?.n?t('{n} could not be deleted.',{n:many(st.n)}):t('The Windows Recycle Bin was emptied.')))}
 const row=(n,s,b)=>`<section class="tbc">${ic('trash')}<div class="grow"><b>${n}</b><span class="mute small">${s}</span></div>${b}</section>`;
 const head=()=>{const n=S.fs.filter(f=>f.del).length,ok=K.ready();
  return`<div class="tbs">${row(t('Trash of this desktop'),n?many(n):t('Empty'),`<button class="p" data-act="tbown" ${n?'':'disabled'}>${ic('trash')}${t('Empty trash')}</button>`)}${row(t('Windows Recycle Bin'),(demo()?t('Sample')+' · ':'')+(!ok?t('To show the files of this computer, allow starting programs.'):busy=='empty'?t('Emptying…'):!st?t('Opening…'):st.e?esc(st.e):st.n?`${many(st.n)}, ${K.size(st.z)}`:t('Empty')),(demo()?'':`<button data-act="open" data-v="sys:bin">${ic('folder')}${t('Open')}</button>`)+`<button class="p" data-act="tbwin" ${ok&&st?.n&&busy!='empty'?'':'disabled'}>${ic('trash')}${t('Empty trash')}</button>`)}</div>`};
 return{head,empty,after:()=>look(),acts:{tbown:()=>emptyTrash(),tbwin:()=>empty()}}})();
