'use strict';
/* =====================================================================
   GAME MODE: while a game is in front, this program keeps out of the way.

   js/watch.js tells which program is in front, whether it fills the screen
   and whether it lies in a folder where games are installed. The game
   itself is never touched: no other priority, nothing read from it, so no
   protection against cheating can mind.

   What changes meanwhile   S.gmbg  the moving background stands still
                            S.gmnt  messages wait until the game ends
                                    (timers and alarms still ring)
                            S.gmlow the widgets stop measuring, and this
                                    program lets others go first
   S.gm   by itself or not      S.gms  known games {id,e,n,on}: on = false
                                       means that the user said it is no game
   ===================================================================== */
const Game=(()=>{
 const demo=()=>!WinApp.on,win_=()=>S.wins.find(w=>w.app=='game'),redraw=()=>calm(()=>{const w=win_();if(w)drawBody(w)});
 /* programs that often fill the screen and are no games */
 const EX=/^(chrome|msedge|firefox|opera|brave|vivaldi|explorer|electron|desktop manager|claude|vlc|mpc-hc(64)?|mpc-be(64)?|potplayer.*|wmplayer|video\.ui|microsoft\.media\.player|netflix.*|spotify|powerpnt|winword|excel|onenote|acrord32|acrobat|code|devenv|idea64|photoshop|blender|resolve|obs64|teams|ms-teams|zoom|discord|telegram|whatsapp.*|photos|microsoft\.photos|lockapp|logonui|searchhost|searchapp|shellexperiencehost|startmenuexperiencehost|applicationframehost|textinputhost|mstsc|vmware.*|virtualbox.*|parsecd|anydesk|teamviewer|notepad.*|windowsterminal|taskmgr|mmc|systemsettings|steam|steamwebhelper|epicgameslauncher|battle\.net|eadesktop|upc|screenclippinghost|snippingtool|dwm|powershell|cmd|consent|.*\.scr)$/i,
  /* small programs that lie next to a game */
  AIDE=/launcher|client|helper|crash|setup|install|unins|updat|redist|anticheat|be?service|webview|overlay/i;
 let man=false,now=null,since=0,over=0,soon=0,missed=0,front=null;
 const known=e=>S.gms.find(g=>g.e==e.toLowerCase());
 const is=f=>{if(!f?.e||EX.test(f.e))return false;const k=known(f.e);return k?k.on:f.dir&&!AIDE.test(f.e)||f.full||f.d3d};
 const on=()=>man||!!now,off_=()=>Screens.near&&!man;
 function begin(f){clearTimeout(soon);soon=0;clearTimeout(over);over=0;if(now?.e==f.e)return;const was=on();now={e:f.e,n:f.n||f.e};since=Date.now();
  if(!known(f.e)){S.gms.unshift({id:uid(),e:f.e.toLowerCase().slice(0,80),n:now.n.slice(0,80),on:true});S.gms.length=Math.min(S.gms.length,60);save()}
  if(!was)enter();redraw()}
 function finish(){clearTimeout(over);over=0;now=null;if(!man)leave();redraw()}
 function enter(){missed=0;Running.keys();Running.desk();Running.strip();if(S.gmlow){Widgets.pause();Watch.calm(true)}}
 function leave(){Running.keys();Running.desk();Running.strip();Watch.calm(false);const n=missed;missed=0;if(n)toast(t(n==1?'1 message came during the game.':'{n} messages came during the game.',{n}),{title:t('Game mode'),kind:'game',ms:12000,acts:[{n:t('Show'),p:1,f:()=>$('center').hidden&&openCenter()}]})}
 /* a short look at another program does not end it */
 function see(f){front=f;if(!S.gm){if(now)finish();return}if(is(f)){if(now)begin(f);else if(!soon)soon=setTimeout(()=>{soon=0;if(is(front))begin(front)},2500)}else{clearTimeout(soon);soon=0;if(now&&!over)over=setTimeout(finish,2e4)}}
 function hand(v){if(man==v)return;const was=on();man=v;if(!was&&on())enter();else if(was&&!on())leave();Wall.rest(man&&S.gmbg);redraw()}
 function mark(e,n,v){const k=known(e);if(k){k.on=v;if(n)k.n=n}else S.gms.unshift({id:uid(),e:e.toLowerCase().slice(0,80),n:(n||e).slice(0,80),on:v});save();if(!v&&now?.e.toLowerCase()==e.toLowerCase())finish();see(front);redraw()}

 /* ================= the window ================= */
 const SAMPLE=[{id:'a',e:'cs2',n:'Counter-Strike 2',on:true},{id:'b',e:'cyberpunk2077',n:'Cyberpunk 2077',on:true},{id:'c',e:'photoviewer',n:'Photo Viewer',on:false}];let demo_=null;
 const list=()=>demo()?demo_||=SAMPLE.map(x=>({...x})):S.gms;
 const week=e=>{let s=0;const d=Use.data.d;for(let i=0;i<7;i++)s+=d[T(-i)]?.a[e]||0;return s};
 const sw=(k,n,d,i)=>`<label class="gmr">${ic(i)}<span class="grow"><b>${t(n)}</b><small class="mute">${t(d)}</small></span><input type="checkbox" role="switch" data-set="${k}" ${S[k]?'checked':''}></label>`;
 const time=()=>now?Tmr.dur(Math.floor((Date.now()-since)/6e4)*6e4,false):'';
 function view(){const l=list(),run=on();
  return`<div class="sz">${demo()?`<p class="demo small">${ic('info')}<span>${t('Sample. Only the Windows app can see when a game starts. You can try the button here too.')}</span></p>`:''}<div class="tml" data-scroll><section class="gmh${run?' on':''}">${orb('game')}<div class="grow"><h2>${run?t('Game mode is on'):t('No game is running')}</h2><p class="mute" data-gmt>${now?esc(now.n)+', '+time():man?t('Until you switch it off'):t(S.gm?'It switches on by itself when a game starts.':'It does not switch on by itself.')}</p></div><button class="${man?'':'p'}" data-act="gmman">${ic(man?'x':'go')}<span>${t(man?'Switch off':'Switch on now')}</span></button></section>
  <section class="gmb">${sw('gm','By itself','When a game is in front','game')}${sw('gmbg','Stop the moving background','It starts again when you come back','image')}${sw('gmnt','Hold back messages','You get them after the game. Timers and alarms still ring.','bell')}${sw('gmlow','Give the game more room','Widgets stop measuring, and this program lets others go first','pulse')}</section>
  <div class="row"><h2 class="grow">${t('My games')}</h2><button data-act="gmadd" aria-haspopup="menu">${ic('plus')}<span>${t('Add')}</span></button></div><div class="gmb">${l.length?l.map(g=>{const w=week(g.e);return`<label class="gmr${g.on?'':' off'}">${ic('game')}<span class="grow"><b class="cut">${esc(g.n)}</b><small class="mute">${g.on?w>=6e4?t('{n} in the last 7 days',{n:Tmr.dur(Math.floor(w/6e4)*6e4,false)}):t('Counts as a game'):t('Does not count as a game')}</small></span><input type="checkbox" role="switch" data-gmx="${g.id}" ${g.on?'checked':''} aria-label="${esc(g.n)}"></label>`}).join(''):`<p class="empty">${t('Games appear here after you have started them once.')}</p>`}</div></div><div class="szf"><p class="mute small grow">${t('It never touches the game itself.')}</p><button data-act="open" data-v="win:vol">${ic('vol')}<span>${t('Volume by program')}</span></button></div></div>`}
 /* what was in front lately, to choose from */
 function add(e){const b=Use.data,seen=new Set(list().map(g=>g.e)),sum={};for(const d of Object.values(b.d))for(const[k,v]of Object.entries(d.a))sum[k]=(sum[k]||0)+v;const l=Object.entries(sum).filter(([k])=>!seen.has(k)&&!EX.test(k)).sort((x,y)=>y[1]-x[1]).slice(0,12),r=e.getBoundingClientRect();
  menu(r.right-240,r.bottom+4,l.length?l.map(([k])=>({n:b.n[k]||k,i:'game',f:()=>demo()?(list().unshift({id:uid(),e:k,n:b.n[k]||k,on:true}),redraw()):mark(k,b.n[k],true)})):[{n:t('Start the game once, then it can be chosen here.'),i:'info',dis:true}])}
 setInterval(()=>{if(document.hidden||!now)return;const e=els.get(win_()?.id)?.querySelector('[data-gmt]'),s=now.n+', '+time();if(e&&e.textContent!=s)e.textContent=s},5000);
 const acts={gmman:()=>hand(!man),gmadd:add};
 function flip(id,v){const g=list().find(x=>x.id==id);if(!g)return;if(demo()){g.on=v;redraw()}else mark(g.e,'',v)}
 return{view,acts,see,flip,script_:EX,get on(){return SCR?!!Screens.state.play:on()},
  /* the game itself is in front: on() lasts a little longer than that */
  get play(){return SCR?!!Screens.state.play:man||!!now&&!Running.raw().some(w=>w.fg&&w.exe.toLowerCase()!=now.e.toLowerCase())},get man(){return SCR?!!Screens.state.man:man},
  /* asked by the background, the widgets and the messages. While this program itself is in front, only the button counts */
  get still(){return SCR?!!Screens.state.still:on()&&S.gmbg&&!off_()},get low(){return SCR?!!Screens.state.low:on()&&S.gmlow&&!off_()},
  hold(){if(!on()||!S.gmnt||off_())return false;missed++;return true},get quiet(){return SCR?!!Screens.state.quiet:on()&&S.gmnt&&!off_()}}
})();
V.game=()=>Game.view();
