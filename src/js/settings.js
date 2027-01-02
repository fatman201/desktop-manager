'use strict';
/* The Settings window. Every row is data, so the search covers all of them. */
const VERSION='5.41.1';
const CATS=[['look','Appearance','image'],['clock','Clock','clock'],['wid','Widgets','widget'],['desk','Desktop and taskbar','desk'],['apps','Apps','grid'],['lang','Language and time','globe'],['time','Time and clipboard','timer'],['game','Game mode','game'],['notif','Notifications','bell'],['keys','Shortcuts','keys'],['lock','Lock screen','lock'],['backup','Backup','save'],['reset','Reset','undo'],['about','About','info']];
const KN={search:'Search',start:'Start menu',settings:'Settings',lock:'Lock',desk:'Show desktop',only:'Only the background',next:'Switch window',close:'Close window',max:'Maximize or restore',down:'Minimize',left:'Snap to the left half',right:'Snap to the right half',full:'Full screen',claude:'Open Claude',clip:'Clipboard history'};
const pv=(act,v,on,img,n,x='')=>`<button data-act="${act}" data-v="${v}" aria-pressed="${on}"><i style="background-image:${esc(img)}">${x}</i>${n}</button>`;
/* c: category, k: saved setting, n: name, d: description, w: extra search words in both languages, o: choices, h: own content */
const SET=[
 {c:'look',n:'Saved looks',d:'Keeps the style, background, colors, clock and widgets together. One click brings them back.',w:'mentett kinézet téma preset profil',h:()=>Looks.row()},
 {c:'look',k:'mode',n:'Mode',w:'theme dark light téma sötét világos',o:[['dark','Dark'],['light','Light'],['sun','Light by day, dark at night'],['auto','Same as system']]},
 {c:'look',n:'Style',d:'Changes the clock, icons, windows, taskbar and background together',w:'stílus kinézet dizájn design theme téma skin',h:()=>`<div class="prev">${OPT.style.map(k=>pv('style',k,k==S.style,Wall.thumb(k,isLight()),t(WALLS[k].n),`<b class="${WALLS[k].pic?'pw':''}" style="font:${STYLES[k]}">10:09</b>`)).join('')}</div>${Pics.missing?`<div><button data-act="thadd">${ic('upload')}${t('Add a theme file')}</button></div>`:''}`},
 {c:'look',n:'Icon look',w:'ikonok megjelenése színes sötét színezett átlátszó üveg clear tinted',h:()=>lookRow()},
 {c:'look',n:'Glass transparency',d:'Windows, taskbar, Start, menus, messages, lock screen and clear icons. The middle is the usual look.',w:'üveg átlátszóság áttetsző glass transparency opacity',h:()=>glassRow()},
 {c:'look',n:'Background',d:'Goes with any style',w:'wallpaper picture háttérkép kép tapéta',h:()=>{const up=S.usePic&&pic;return`<div class="prev">${OPT.wall.map(n=>pv('wall',n,!up&&S.wauto=='off'&&n==S.wall,Wall.thumb(n,isLight()),t(WALLS[n].n))).join('')}${pic?pv('usepic','1',!!up,`url("${pic}")`,t('My picture')):''}</div><div class="row wrap"><button data-act="pickbg">${ic('upload')}${t('Choose a picture')}</button>${pic?`<button data-act="nopic">${ic('trash')}${t('Remove picture')}</button>`:''}</div>`}},
 {c:'look',n:'Background that changes by itself',d:'Another picture by the time of day or by the weather',w:'háttér automatikus napszak időjárás reggel este éjszaka auto wallpaper',h:()=>Looks.autoRow()},
 {c:'look',n:'Accent color',w:'color szín kiemelőszín kék lila piros zöld narancs rózsaszín',h:()=>`<div class="accs">${Object.keys(ACC).map(k=>`<button data-act="setacc" data-v="${k}" aria-pressed="${k==S.acc}"><i style="background:${k=='auto'?'var(--auto)':`hsl(${ACC[k]} 85% 56%)`}"></i>${t(k=='auto'?ACC.auto:k[0].toUpperCase()+k.slice(1))}</button>`).join('')}</div>`},
 {c:'look',n:'Dim background',w:'sötétítés fényerő brightness',h:()=>`<input type="range" data-dim min="0" max="80" value="${S.dim}" aria-label="${t('Dim background')}">`},
 {c:'look',k:'size',n:'Text size',w:'font betű méret nagy kicsi',o:[[.9,'Small'],[1,'Normal'],[1.15,'Large'],[1.3,'Largest']]},
 {c:'look',k:'own',n:'Programs keep their own sign',d:'Drawn from the real icon of each program, in the shape and colors of the style. Works only in the Windows app.',w:'ikon icon saját jel logó program alkalmazás'},
 {c:'look',k:'bub',n:'Bubble effect',d:'What the mouse points at grows a little, then goes back',w:'buborék nagyítás egér hover'},
 {c:'look',k:'motion',n:'Animations',d:'Flowing background and smooth transitions',w:'motion mozgás'},
 {c:'clock',n:'Preview',w:'óra előnézet',h:()=>`<div class="ckprev" style="background-image:${esc(wallImg())}"><div class="bigclock" data-clock="big">${bigClock()}</div></div>`},
 {c:'clock',n:'Letters',w:'óra betűtípus karakter font clock',h:()=>`<div class="prev ckf">${Object.entries(CKF).map(([k,[n,f]])=>`<button data-act="seg" data-k="ckfont" data-v="${k}" aria-pressed="${k==S.ckfont}"><i><b style="font-family:${f?`'${f}',`:''}Inter,sans-serif">10:09</b></i>${t(n)}</button>`).join('')}</div>`},
 {c:'clock',n:'Clock size',w:'óra nagyság méret',h:()=>`<div class="row"><input type="range" data-ck min="50" max="150" step="5" value="${S.cksize}" aria-label="${t('Clock size')}"><span class="mute small">${S.cksize}%</span></div>`},
 {c:'clock',k:'ckw',n:'Thickness',w:'óra vastagság vékony vastag',o:[['auto','As the style'],['100','Thin'],['300','Light weight'],['500','Medium'],['800','Bold']]},
 {c:'clock',n:'Clock color',w:'óra szín',h:()=>`<div class="accs">${OPT.ckc.map(k=>`<button data-act="seg" data-k="ckc" data-v="${k}" aria-pressed="${k==S.ckc}"><i style="background:${k=='auto'?'var(--dink)':k=='accent'?'var(--accent)':`hsl(${ACC[k]} 85% 66%)`}"></i>${t(k=='auto'?'As the style':k=='accent'?'Accent color':k[0].toUpperCase()+k.slice(1))}</button>`).join('')}</div>`},
 {c:'clock',k:'cke',n:'Effect',w:'óra stílus hatás ragyogás neon',o:[['auto','As the style'],['plain','Plain'],['fade','Fading'],['glow','Glowing']]},
 {c:'clock',k:'ckl',n:'Hours and minutes',w:'óra elrendezés egymás alatt',o:[['auto','As the style'],['line','Side by side'],['stack','One above the other']]},
 {c:'clock',k:'ckp',n:'Clock position',d:'You can also drag the clock, the date and the important tasks anywhere on the desktop.',w:'óra helye fent lent középen',o:[['auto','As the style'],['top','Top'],['mid','Middle'],['low','Bottom']]},
 {c:'clock',k:'cksec',n:'Show seconds',w:'óra másodperc'},
 {c:'desk',n:'Full screen',d:'Without a title bar, over the Windows taskbar',w:'teljes képernyő fullscreen kilépés tálca keret windows taskbar',h:()=>fullRow()},
 {c:'desk',k:'deskup',n:'This desktop instead of the Windows one',d:'When the desktop of Windows would come up, for example with Win+D, this app comes up instead. To reach the Windows desktop, choose Minimize in the Start menu. Works only in the Windows app.',w:'windows asztal win d háttér minimalizálás'},
 {c:'desk',k:'edgebar',n:'This taskbar over other programs',d:'While another program is in front, move the mouse to the side of the screen where this taskbar is set to be, and it comes up. The hidden Windows taskbar stays away. Not over full-screen videos and games. Works only in the Windows app.',w:'tálca windows egér széle taskbar'},
 {c:'desk',k:'peek',n:'Preview on the taskbar',d:'Rest the mouse on the button of an open program: a small picture of its window comes up. Click it to open the window, or its X to close it.',w:'tálca előnézet kis kép bezárás x windows'},
 {c:'desk',k:'twin',n:'Other screens',d:'With more than one screen: what is shown there instead of the Windows desktop. With the full desktop, icons, widgets and windows can be dragged from one screen to the other. Works only in the Windows app.',get dh(){return WinApp.on&&!Screens.can()?'The full desktop on the other screens needs the newest installer of this program. Until then the background and the clock are shown there.':undefined},w:'monitor képernyő kijelző második másik több háttér óra',o:[['full','Full desktop'],['clock','Background and clock'],['bg','Background only'],['off','Windows desktop']]},
 {c:'desk',k:'icon',n:'Icon size',w:'ikon',o:[['s','Small'],['m','Medium'],['l','Large']]},
 {c:'desk',k:'dbl',n:'Open icons with a double click',d:'When off, one click opens them',w:'dupla kattintás egér mouse'},
 {c:'wid',k:'wgclk',n:'Clock',d:'The large clock on the desktop',w:'óra widget'},
 {c:'wid',k:'wgdat',n:'Date',d:'The day of the week, the month and the day',w:'dátum nap óra widget'},
 {c:'wid',k:'wgimp',n:'Important tasks',d:'Tasks that are high priority or due within three days',w:'fontos feladat teendő widget'},
 {c:'wid',k:'wgwx',n:'Weather',d:'Now, today and the next five days',w:'időjárás hőmérséklet eső widget'},
 {c:'wid',k:'wgwxl',n:'Weather under the clock',d:'One short line below the large clock',w:'időjárás óra widget'},
 {c:'wid',n:'City',d:'The weather comes from Open-Meteo. Only the city is sent there.',w:'város hely időjárás',h:()=>Widgets.cityRow()},
 {c:'wid',k:'wgpc',n:'Computer monitor',d:'Processor, memory, graphics card and free space',w:'gépfigyelő processzor memória videokártya cpu ram gpu lemez hely widget'},
 {c:'wid',k:'wgcal',n:'Calendar',d:'The month and what comes next',w:'naptár hónap widget'},
 {c:'wid',k:'wgnote',n:'Note',d:'Write a note right on the desktop',w:'jegyzet widget'},
 {c:'wid',k:'wgmus',n:'Music',d:'What plays now, with buttons',w:'zene lejátszó spotify youtube widget'},
 {c:'wid',k:'wgtim',n:'Timer',d:'Start one with a click, and see the next alarm',w:'időzítő ébresztő widget'},
 {c:'wid',k:'wgscr',n:'Screen time',d:'Today’s time and the three most used programs',w:'képernyőidő gépidő widget'},
 {c:'wid',n:'Size and color',d:'Of all widgets, or only of the one you choose here',w:'widget méret nagyság szín kicsi nagy',h:()=>Widgets.lookRow()},
 {c:'wid',k:'wglock',n:'Lock the widgets in place',d:'They can’t be moved by accident',w:'rögzítés zárolás widget'},
 {c:'wid',n:'Arrange widgets',d:'Drag a widget to move it. This button puts all of them back in order.',w:'elrendezés hely widget',h:()=>`<div><button data-act="wgtidy">${ic('grid')}${t('Arrange widgets')}</button></div>`},
 {c:'desk',k:'side',n:'Taskbar position',d:'On a narrow screen it is always at the bottom',w:'tálca helye oldal',o:[['bottom','Bottom'],['top','Top'],['left','Left'],['right','Right']]},
 {c:'desk',n:'Open programs on the taskbar',d:'Windows of your programs, next to the windows of this desktop',w:'futó megnyitott programok alkalmazások ablakok tálca running apps',h:()=>runRow()},
 {c:'desk',k:'sp',n:'Music panel',d:'Spotify and YouTube at the side, laid out like a phone app, in the colors of the background',w:'spotify youtube zene lejátszó music player oldalsáv'},
 {c:'desk',k:'spbig',n:'Large player',d:'Seek bar, shuffle and repeat stay at the bottom of the Spotify panel',w:'zene spotify lejátszó tekerés'},
 {c:'desk',k:'sprem',n:'Show the time left',d:'Instead of the length of the song',w:'zene spotify youtube hátralévő idő'},
 {c:'desk',k:'spside',n:'Side of the music panel',w:'spotify youtube zene bal jobb',o:[['right','Right'],['left','Left']]},
 {c:'desk',k:'clbar',n:'Claude button on the taskbar',d:'Next to the Start button',w:'claude gomb tálca'},
 {c:'desk',k:'hide',n:'Hide the taskbar automatically',d:'It returns when you point at, or tap, the edge of the screen',w:'elrejtés tálca autohide'},
 {c:'apps',n:'Windows app',w:'install telepítés exe program engedély permission indítás chrome',h:()=>winRow()},
 {c:'apps',n:'Your apps',w:'add edit delete hozzáadás szerkesztés törlés program induláskor startup discord steam chrome spotify vs code',h:()=>`<div>${S.apps.map(x=>`<div class="item apprw" data-id="${x.id}">${ic(x.i)}<span class="t"><span>${esc(x.n)}<br><span class="small ${Launcher.plan(x)=='none'?'hi':'mute'}">${esc(howText(x))}</span></span></span><label class="ck small"><input type="checkbox" data-boot="app:${x.id}" ${S.boot.includes('app:'+x.id)?'checked':''}>${t('At startup')}</label>${btn('etile','edit',t('Edit')+': '+x.n,'data-k="apps"')}${btn('dapp','trash',t('Delete')+': '+x.n)}</div>`).join('')||none(t('No apps yet. Add the ones you use most.'))}</div><div><button class="p" data-act="etile" data-k="apps">${ic('plus')}${t('Add app')}</button></div>`},
 {c:'apps',n:'Windows that open at startup',dh:'Built-in windows open by themselves, and so do the programs you marked above.',d:'Built-in windows open by themselves. A browser starts a program only after a click, so programs appear in a message with one button each.',w:'induláskor indítás autostart',h:()=>`<div class="checks">${Object.keys(W).filter(k=>!W[k].hid&&k!='settings').map(k=>`<label class="ck"><input type="checkbox" data-boot="win:${k}" ${S.boot.includes('win:'+k)?'checked':''}>${ic(W[k].i)}<span>${t(W[k].n)}</span></label>`).join('')}</div>`},
 {c:'lang',k:'lang',n:'Language',w:'nyelv magyar angol hungarian english',o:[['hu','Magyar'],['en','English']]},
 {c:'lang',k:'h12',n:'Clock format',w:'óra 12 24 idő time am pm',o:[[false,'24-hour'],[true,'12-hour']]},
 {c:'notif',k:'ntOn',n:'Notifications',dh:'They appear here. Reminders also show up in Windows while another program is in front.',d:'They appear inside this page, not in Windows',w:'értesítés'},
 {c:'notif',k:'ntDue',n:'Due tasks',d:'Once a day, tells you what is due or overdue',w:'feladat határidő emlékeztető reminder'},
 {c:'notif',k:'ntwin',n:'Notifications of other programs',d:'Messages of Discord, Chrome and others come up in the style of this app, over other programs too. The bubbles of Windows are hidden while this app runs. Works only in the Windows app.',w:'értesítés windows buborék discord toast program üzenet'},
 {c:'notif',n:'Sample notification',d:'So you can see how they look.',w:'értesítés próba teszt minta',h:()=>`${Bell.why?`<p class="small" role="status">${t(Bell.why=='noaccess'?'Windows does not let this app read the notifications. Allow it in Windows: Settings, Privacy, Notifications.':'Windows did not answer, so its own bubbles come up for now. It tries again by itself.')}</p>`:''}<button data-act="belltry">${ic('bell')}<span>${t('Show a sample')}</span></button>`},
 {c:'notif',k:'dnd',n:'Do not disturb',d:'Notifications are collected without popping up',w:'ne zavarjanak csend quiet'},
 {c:'time',k:'tmsnd',n:'Alarm sound',d:'For timers and alarms',w:'ébresztő időzítő hang csengés timer',o:[['bell','Bell'],['soft','Gentle'],['beep','Beeping']]},
 {c:'time',n:'Volume of the alarm',d:'It begins quietly and gets louder. The volume of Windows counts too.',w:'ébresztő időzítő hangerő',h:()=>Tmr.volRow()},
 {c:'time',k:'tmsnz',n:'Snooze',w:'szundi ébresztő',o:[[5,'5 min'],[10,'10 min'],[15,'15 min']]},
 {c:'time',k:'clip',n:'Clipboard history',d:'Keeps the text you copy, on this computer. Works only in the Windows app.',w:'vágólap előzmények másolás clipboard'},
 {c:'time',k:'clkeep',n:'Keep copied texts for',d:'Pinned ones stay',w:'vágólap törlés',o:[[1,'1 day'],[7,'7 days'],[30,'30 days'],[0,'No limit']]},
 {c:'time',k:'scr',n:'Screen time',d:'Measures how long you use which program. Works only in the Windows app.',w:'képernyőidő gépidő mérés'},
 {c:'time',k:'stlim',n:'Tell me after this much time',d:'One message a day',w:'képernyőidő figyelmeztetés korlát limit',o:[[0,'Never'],[2,'2 hours'],[3,'3 hours'],[4,'4 hours'],[6,'6 hours'],[8,'8 hours']]},
 {c:'game',k:'gm',n:'Game mode by itself',d:'When a game is in front. Works only in the Windows app.',w:'játék mód gaming fps automatikus'},
 {c:'game',k:'gmbg',n:'Stop the moving background',d:'It starts again when you come back',w:'játék háttér mozgás'},
 {c:'game',k:'gmnt',n:'Hold back messages',d:'You get them after the game. Timers and alarms still ring.',w:'játék értesítés némítás'},
 {c:'game',k:'gmlow',n:'Give the game more room',d:'Widgets stop measuring, and this program lets others go first',w:'játék teljesítmény fps gyorsítás'},
 {c:'game',n:'My games',d:'Which programs count as a game',w:'játékok lista',h:()=>`<div class="row wrap"><button data-act="open" data-v="win:game">${ic('game')}${t('Open game mode')}</button><button data-act="open" data-v="win:vol">${ic('vol')}${t('Volume by program')}</button></div>`},
 {c:'keys',n:'Keyboard shortcuts',w:'billentyű gyorsbillentyű hotkey ctrl alt',d:'Click one, then press the new keys. Escape cancels.',h:()=>`<div>${Object.keys(KN).map(k=>`<div class="item"><span class="t"><span>${t(KN[k])}</span></span><button class="kbd" data-act="rec" data-v="${k}">${RK==k?t('Press the keys'):keyName(S.keys[k])}</button></div>`).join('')}</div><div><button data-act="keysreset">${ic('undo')}${t('Default shortcuts')}</button></div>`},
 {c:'keys',k:'hot',n:'Switch windows from every program',d:'Hold Ctrl and press the other key, also while another program is in front. Í is the key beside the left Shift. That program does not get these keys: with Ctrl+Tab a browser no longer changes its tabs. In games it works too, except Ctrl+Tab. Works only in the Windows app.',w:'alt tab ablakváltó ctrl váltás',o:[['lt','Ctrl+Í'],['tab','Ctrl+Tab'],['f1','Ctrl+F1'],['off','Off']]},
 {c:'lock',n:'PIN code',w:'jelszó password zárolás',d:'Covers the screen from a glance. It does not encrypt your data.',h:()=>`<div class="row wrap">${S.pin?`<button data-act="setpin">${ic('lock')}${t('Change PIN')}</button><button data-act="nopin">${ic('trash')}${t('Remove PIN')}</button>`:`<button data-act="setpin">${ic('lock')}${t('Set a PIN')}</button>`}<button data-act="lock">${t('Lock now')}</button></div>`},
 {c:'lock',k:'lockStart',n:'Lock at startup',w:'induláskor zárolás'},
 {c:'lock',k:'lockMin',n:'Lock when idle',w:'automatikus zárolás idő',o:[[0,'Never'],[5,'5 min'],[15,'15 min'],[30,'30 min']]},
 {c:'backup',n:'Export backup',w:'mentés letöltés save download',d:'Everything is saved in this browser only. Export a backup to keep it safe or move it to another computer.',h:()=>`<div><button class="p" data-act="export">${ic('download')}${t('Export backup')}</button></div>`},
 {c:'backup',n:'Import backup',w:'visszatöltés betöltés restore load',d:'Replaces what is here now. Backups from the earlier version work too.',h:()=>`<div><button data-act="pickimp">${ic('upload')}${t('Choose a backup file')}</button></div>`},
 {c:'reset',n:'Reset settings',w:'alapértelmezett visszaállítás default',d:'Puts every setting back. Tasks, notes, files and apps stay.',h:()=>`<div><button data-act="rset">${ic('undo')}${t('Reset settings')}</button></div>`},
 {c:'reset',n:'Reset the desktop layout',w:'ikonok ablakok elrendezés layout windows',d:'Closes the windows and puts the icons back in order.',h:()=>`<div><button data-act="rlay">${ic('grid')}${t('Reset the desktop layout')}</button></div>`},
 {c:'reset',n:'Delete everything',w:'minden törlése gyári wipe factory',d:'Removes all tasks, notes, files, apps and settings from this browser.',h:()=>`<div><button class="hi" data-act="rall">${ic('trash')}${t('Delete everything')}</button></div>`},
 {c:'about',n:'Update',w:'frissítés újraindítás új verzió update restart',h:()=>Upd.row()},
 {c:'about',n:'Version and storage',w:'about névjegy verzió version',h:()=>`<dl><dt>${t('Name')}</dt><dd>Desktop Manager</dd><dt>${t('Version')}</dt><dd>${VERSION}</dd><dt>${t('Storage used')}</dt><dd>${used()}</dd><dt>${t('Program launcher')}</dt><dd>${Launcher.hostName?esc(Launcher.hostName):t('Browser: app links and web addresses only')}</dd></dl><p class="mute">${Launcher.hostName?t('This is an app inside Windows, not a real operating system. It starts programs and shows the files of your computer. My files and Trash belong to this desktop only.'):t('This is a web page, not a real operating system. It can’t see your real files, run .exe programs or tell whether a program started.')}</p>`}];
function used(){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^dm/.test(k))n+=k.length+localStorage.getItem(k).length}}catch(e){return t('Unknown')}return t('{n} KB of about 5000 KB',{n:Math.round(n/1024)})}
const dsc=r=>Launcher.hostName&&r.dh||r.d;
const setMatch=(r,q)=>fold([r.n,t(r.n),t(dsc(r)),r.w||'',(r.o||[]).map(o=>t(o[1])).join(' '),t(CATS.find(c=>c[0]==r.c)[1])].join(' ')).includes(q);
function control(r){if(r.h)return r.h();const v=S[r.k];return r.o?`<div class="seg" role="group" aria-label="${t(r.n)}">${r.o.map(([x,n])=>`<button data-act="seg" data-k="${r.k}" data-v="${x}" aria-pressed="${x===v}">${t(n)}</button>`).join('')}</div>`:`<input type="checkbox" role="switch" data-set="${r.k}" ${v?'checked':''} aria-label="${t(r.n)}">`}
const setRow=r=>`<section class="set${r.h?' wide':''}" data-n="${r.n}"><div class="grow"><h2>${t(r.n)}</h2>${r.d?`<p class="mute small">${t(dsc(r))}</p>`:''}</div>${r.h?`<div class="col">${control(r)}</div>`:control(r)}</section>`;
function setBody(w){const q=fold(ts(w).q||'').trim(),cat=w.a.cat||'look';if(q){const l=SET.filter(r=>setMatch(r,q));return l.length?CATS.map(([c,n])=>{const x=l.filter(r=>r.c==c);return x.length?`<h1>${t(n)}</h1>${x.map(setRow).join('')}`:''}).join(''):none(t('No setting matches. Try another word.'))}return`<h1>${t(CATS.find(c=>c[0]==cat)?.[1]||'Appearance')}</h1>${SET.filter(r=>r.c==cat).map(setRow).join('')}`}
const settingsView=w=>`<div class="sw"><div class="snav"><input data-setq type="search" value="${esc(ts(w).q||'')}" placeholder="${t('Search settings')}" aria-label="${t('Search settings')}"><div class="slist">${CATS.map(([c,n,i])=>`<button data-act="cat" data-v="${c}" aria-label="${t(n)}" ${!ts(w).q&&(w.a.cat||'look')==c?'aria-current="page"':''}>${ic(i)}<span class="cut">${t(n)}</span></button>`).join('')}</div></div><div class="smain" data-scroll>${setBody(w)}</div></div>`;
function flash(w,r){const e=els.get(w.id)?.querySelector(`.set[data-n="${CSS.escape(r.n)}"]`);if(e){e.scrollIntoView({block:'center'});anim(e,[{background:'var(--tile)'},{background:'transparent'}],1400)}}
/* change one setting: it takes effect at once */
function set(k,v){S[k]=v;if(k=='ckp')Widgets.settle();paint();save();refresh()}

/* ---- shortcuts ---- */
let RK='';
const keyName=k=>k.replace('ArrowUp','↑').replace('ArrowDown','↓').replace('ArrowLeft','←').replace('ArrowRight','→');
function combo(e){if(e.getModifierState?.('AltGraph'))return'';let k=e.key;if(['Control','Alt','Shift','Meta','Dead','AltGraph','CapsLock'].includes(k)&&!/^(Key|Digit)/.test(e.code||''))return'';
 if(/^[a-z0-9]$/i.test(k))k=k.toUpperCase();else if(/^Key[A-Z]$/.test(e.code))k=e.code[3];else if(/^Digit\d$/.test(e.code))k=e.code[5];else if(k==' ')k='Space';
 return(e.ctrlKey||e.metaKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+k}
function record(e){e.preventDefault();e.stopPropagation();const k=RK,c=combo(e);if(e.key=='Escape'){RK='';return refresh()}if(!c)return;
 if(!/^(Ctrl|Alt)\+/.test(c)&&!/^(Shift\+)?F\d+$/.test(c))return say(t('Use Ctrl or Alt with another key.'));
 if(/^Ctrl\+(Shift\+)?(W|T|N|R|Q|Tab|C|V|X|A|Z)$/.test(c)||/^Alt\+(F4|Tab|Space)$/.test(c)||/^F(5|11|12)$/.test(c))return say(t('{k} is used by the browser or Windows. Choose another.',{k:c}));
 const o=Object.keys(S.keys).find(x=>x!=k&&S.keys[x]==c);if(o)return say(t('{k} already belongs to “{n}”.',{k:c,n:t(KN[o])}));
 S.keys[k]=c;RK='';save();refresh()}

/* ---- PIN ---- */
function setPin(){if(!window.crypto?.subtle)return say(t('This browser can’t store a PIN safely.'));ask({title:S.pin?t('Change PIN'):t('Set a PIN'),note:t('4 to 8 digits. If you forget it, the lock screen can remove it after 30 seconds.'),fields:[{k:'pina',label:t('New PIN'),type:'password',v:'',attr:'inputmode="numeric" autocomplete="off"'},{k:'pinb',label:t('New PIN again'),type:'password',v:'',attr:'inputmode="numeric" autocomplete="off"'}],save:v=>{if(!/^\d{4,8}$/.test(v.pina))return t('Use 4 to 8 digits.');if(v.pina!=v.pinb)return t('The two PINs differ.');hash(v.pina).then(h=>{S.pin=h;save();refresh();say(t('PIN set'))})}})}

/* ---- backup and reset ---- */
async function exportAll(){const x=snap(),d=parse(x.s);delete d.pin;d.locked=false;const data=JSON.stringify({app:'desktop-manager',saved:new Date().toISOString(),data:d,picture:pic,blobs:x.blobs},null,1),r=await saveOut(`desktop-manager-${T()}.json`,data);
 if(r===true)return say(t('Backup exported'));if(r===false)return say(t('The backup was not saved'));
 ask({title:t('Copy your backup'),note:t('This view can’t save files. Copy the text and keep it in a file ending in .json.'),fields:[{k:'x',type:'area',label:t('Backup text'),v:data}],ok:t('Copy'),save:()=>{copy(data);return null}})}
async function copy(s){try{await navigator.clipboard.writeText(s);say(t('Copied'))}catch(e){const a=document.createElement('textarea');a.value=s;($('dlg').open?$('dlg'):document.body).append(a);a.select();const ok=document.execCommand('copy');a.remove();say(ok?t('Copied'):t('Copying is blocked in this browser'))}}
const IMG=/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
function redo(){paint();closePanels();els.forEach(e=>e.remove());els.clear();active=top_()?.id||null;refresh()}
function swap(x,msg){const was=snap();if(!restore(x)){restore(was);redo();return say(t('There is not enough storage for this backup. Nothing was changed.'))}redo();say(msg,()=>{restore(was);redo()})}
async function importFile(f){let o;try{o=JSON.parse(await f.text())}catch(e){}if(o?.app!='desktop-manager'||!o.data)return say(t('That is not a Desktop manager backup'));const N=norm(o.data);N.pin=S.pin;N.locked=false;
 const blobs={};for(const x of N.fs)if(x.k=='img'&&IMG.test(o.blobs?.[x.id]))blobs[x.id]=o.blobs[x.id];N.fs=N.fs.filter(x=>x.k!='img'||blobs[x.id]);
 ask({title:t('Replace everything?'),note:t('The backup has {a} tasks, {v} events, {b} notes, {c} apps, {d} websites and {e} files. It replaces what is here now.',{a:N.tasks.length,v:N.ev.length,b:N.notes.length,c:N.apps.length,d:N.links.length,e:N.fs.length}),ok:t('Replace'),save:()=>{swap({s:JSON.stringify(N),pic:IMG.test(o.picture)?o.picture:'',blobs},t('Backup imported'));return null}})}
async function picture(f){let u;try{u=typeof f=='string'?f:await shrink(f,2560)}catch(e){return say(t('That picture could not be opened'))}const ok=put('dm-pic',u);pic=u;S.wauto='off';S.usePic=true;paint();save();refresh();say(ok?t('Background changed'):t('The picture is too large to keep after closing'))}
function pickOne(accept,f){const i=document.createElement('input');i.type='file';i.accept=accept;i.style.display='none';i.id='pick1';i.onchange=()=>{if(i.files[0])f(i.files[0]);i.remove()};document.getElementById('pick1')?.remove();document.body.append(i);i.click()}
