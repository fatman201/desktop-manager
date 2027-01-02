'use strict';
/* Small helpers, icons, and everything that is saved in this browser. */
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),uid=()=>Math.random().toString(36).slice(2,10).padEnd(8,'0');
const clamp=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b)),fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,T=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const I={home:'M4 11 12 4l8 7v9h-5v-6H9v6H4z',check:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M8.5 12l2.5 2.5 4.5-5',cal:'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7',note:'M6 4h8l5 5v11H6zM14 4v5h5M9 13h7M9 16.5h5',grid:'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',layers:'M12 4l8 4.5-8 4.5-8-4.5zM4 13l8 4.5 8-4.5',folder:'M4 6h6l2 2.5h8V19H4z',search:'M5 10.5a5.5 5.5 0 1 0 11 0 5.5 5.5 0 1 0-11 0M15 15l5 5',globe:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M4 12h16M12 4c5 5 5 11 0 16M12 4c-5 5-5 11 0 16',chat:'M4 5h16v11h-8l-4 4v-4H4z',image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',tune:'M4 8h8M16 8h4M12 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 16h2M10 16h10M6 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0',side:'M4 5h16v14H4zM10 5v14',users:'M6 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3.5 19c0-7 11-7 11 0M15 6.5a3 3 0 0 1 0 5.5M17 14c2.5.5 3.5 2.5 3.5 5',camera:'M4 8h4l1.5-2.5h5L16 8h4v11H4zM9 13a3 3 0 1 0 6 0 3 3 0 1 0-6 0',play:'M4 6h16v12H4zM10.5 9.5v5l4-2.5z',music:'M9 17V6l10-2v11M4 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M14 15a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',phone:'M7 3.5h10v17H7zM11 17.5h2',mail:'M4 6h16v12H4zM4 7l8 6 8-6',code:'M9 7l-5 5 5 5M15 7l5 5-5 5',game:'M7 8h10c4 0 4 9 1.5 9-1.5 0-2-2.5-3.5-2.5H9C7.5 14.5 7 17 5.5 17 3 17 3 8 7 8zM8.5 10v3M7 11.5h3M16 11.5h.01',star:'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z',heart:'M12 19C2 12 5 5 9 5.5c2 .2 3 2 3 2s1-1.8 3-2c4-.5 7 6.5-3 13.5z',book:'M5 5h6l1 1 1-1h6v13h-6l-1 1-1-1H5zM12 6v13',work:'M4 8h16v11H4zM9 8V5h6v3M4 13h16',app:'M4 5h16v14H4zM4 9h16',plus:'M12 5v14M5 12h14',x:'M6 6l12 12M18 6 6 18',edit:'M5 19l1-4L16 5l3 3L9 18z',trash:'M5 7h14M9 7V4.5h6V7M7 7l1 12.5h8L17 7',pin:'M9 4h6l-1 6 3 3H7l3-3zM12 13v7',grip:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',left:'M14 6l-6 6 6 6',right:'M10 6l6 6-6 6',copy:'M8 8h11v11H8zM5 16V5h11',
 drive:'M6 4.5h12l2.5 9V19h-17v-5.5zM3.5 13.5h17M7 16.3h3.5M17 16.3h.01',ask:'M6.5 4.5h11A2.5 2.5 0 0 1 20 7v7a2.5 2.5 0 0 1-2.5 2.5H12L7.5 20v-3.5h-1A2.5 2.5 0 0 1 4 14V7a2.5 2.5 0 0 1 2.5-2.5zM8 8.8h8M8 12.2h4.5',
 gear:'M4 8h8M16 8h4M12 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 16h2M10 16h10M6 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 start:'M4.0 5.5a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M10.5 5.5a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M17.0 5.5a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M4.0 12a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M10.5 12a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M17.0 12a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M4.0 18.5a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M10.5 18.5a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0M17.0 18.5a1.5 1.5 0 1 0 3.0 0 1.5 1.5 0 1 0-3.0 0',lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',bell:'M6 17h12l-1.5-2.5V11a4.5 4.5 0 0 0-9 0v3.5zM10.5 20h3',calc:'M6 4h12v16H6zM9 8h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
 dots:'M4.6 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0M17.4 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',rep:'M5 11a5 5 0 0 1 5-5h8M15 3l3 3-3 3M19 13a5 5 0 0 1-5 5H6M9 21l-3-3 3-3',restart:'M19 12a7 7 0 1 1-2.1-5M19 4v4h-4',moon:'M18.5 14.500A7.500 7.500 0 0 1 9.500 5.500a7.500 7.500 0 1 0 9 9z',out:'M10 5H5v14h5M10 12h10M16 8l4 4-4 4',pulse:'M4 12h4l2.500-6 4 12 2.500-6h3',panel:'M5 5h14v14H5zM9 15v-3M12 15V9M15 15v-4',
 min:'M6 12h12',max:'M6 6h12v12H6z',unmax:'M6 9h9v9H6zM9 9V6h9v9h-3',up:'M12 19V5M6 11l6-6 6 6',upload:'M12 16V5M7.5 9.5L12 5l4.5 4.5M5 16v3h14v-3',download:'M12 5v11M7.5 11.5L12 16l4.5-4.5M5 16v3h14v-3',
 text:'M6 4h8l5 5v11H6zM14 4v5h5M9 12h7M9 15h7M9 18h4',keys:'M3 7h18v10H3zM6.5 10.5h.01M10 10.5h.01M14 10.5h.01M17.5 10.5h.01M8 14h8',info:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 11v5M12 8h.01',warn:'M12 4.5 21 19H3zM12 10v4.5M12 17h.01',undo:'M9 6 4.5 10.5 9 15M4.5 10.5H15a4.5 4.5 0 0 1 0 9h-3',list:'M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01',save:'M5 5h11l3 3v11H5zM8 5v5h7V5M8 19v-5h8v5',cut:'M6 6l12 10M18 6 6 16M4 17.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 17.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',power:'M12 4v8M7.5 7a7 7 0 1 0 9 0',desk:'M4 5h16v11H4zM9 20h6M12 16v4',down:'M6 9.500l6 6 6-6',shuf:'M4 7h3.500l8 10H20M4 17h3.500l2.300-2.900M13.200 9.900L15.500 7H20M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500'};
const PICK=['app','globe','mail','code','music','play','game','camera','chat','phone','users','star','heart','book','work','folder','image','note'];
Object.assign(I,{pie:'M11 5.500A7.500 7.500 0 1 0 18.500 13H11zM14 4a6.500 6.500 0 0 1 6 6h-6z',box:'M4 8.500 12 4.500l8 4v8l-8 4-8-4zM4 8.500l8 4 8-4M12 12.500v8',clock:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 7.500V12l3 2',chup:'M6 14.500l6-6 6 6',vol:'M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11',mute:'M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM16 9.500l5 5M21 9.500l-5 5'});
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]||I.app}"/></svg>`;
/* Every icon: [hue, kind of tile, strength of the color, hue of the sign].
   w = colored tile, white sign   l = light tile, colored sign   d = bright tile, dark sign   k = dark tile, bright sign
   js/look.js turns these into colors and pulls the hues a little toward the wallpaper. */
const HUES={check:[22,'w',86],cal:[356,'l',74],note:[47,'d',94],folder:[207,'w',78],calc:[225,'k',10,28],grid:[268,'l',66],users:[334,'l',70],layers:[166,'d',62],tune:[218,'w',13],trash:[220,'l',9],text:[218,'l',70],image:[14,'d',88],desk:[196,'d',74],download:[142,'k',40],drive:[184,'w',80],ask:[322,'w',62],
 chat:[232,'w',72],game:[271,'w',58],globe:[198,'l',90],music:[142,'w',58],code:[212,'k',55,190],mail:[210,'l',85],play:[2,'w',74],camera:[330,'k',34],phone:[128,'d',56],star:[232,'k',36,47],heart:[346,'l',80],book:[28,'w',44],work:[30,'k',42],app:[222,'w',30],gear:[216,'k',22,210],pulse:[158,'k',32,142],panel:[224,'d',84],pie:[78,'d',78],timer:[36,'k',36],bell:[52,'l',82],clip:[256,'l',74],hour:[300,'w',56],vol:[8,'d',84],
 a0:[14,'w',70],a1:[196,'w',84],a2:[48,'k',30],a3:[282,'l',62],a4:[160,'w',64],a5:[250,'d',86],a6:[340,'d',84],a7:[92,'k',36],a8:[24,'l',82],a9:[300,'k',34]};
const orbVars=n=>`--c:var(--i-${n});--g:var(--g-${n});--h:var(--h-${n})`;
/* a program without a sign of its own gets its first letter, in a color that belongs to its name */
const mono=s=>{const c=(String(s).match(/[\p{L}\p{N}]/u)||['?'])[0].toLocaleUpperCase();return`<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path class="gb" d="M17 7h19a5.500 5.500 0 0 1 5.500 5.500V31a5.500 5.500 0 0 1-5.500 5.500H17a5.500 5.500 0 0 1-5.500-5.500V12.500A5.500 5.500 0 0 1 17 7z" opacity=".32"/><text class="gf" x="24" y="35.500" text-anchor="middle" font-size="33" font-weight="700">${esc(c)}</text></svg>`};
/* two programs with the same sign never share a color: the first keeps it, the next ones get a free one from a0…a9 */
const seed=n=>{let h=2166136261;for(const c of fold(n))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return(h>>>8)%10};
const tone=(k,name)=>{const own=new Set(['folder','check','cal','note','calc','tune','trash','grid','users','layers','drive','ask','gear','pulse','panel','pie']),id=a=>a.i+'|'+fold(a.n),me=k+'|'+fold(name);
 for(const a of S.apps||[]){let c=HUES[a.i]?a.i:'app';if(c=='app'||own.has(c)){let q=seed(a.n);for(let i=0;i<10&&own.has('a'+q);i++)q=(q+1)%10;c='a'+q}own.add(c);if(id(a)==me)return c}
 return k=='app'?'a'+seed(name):k};
/* from: only for programs, where their real icon can be found (js/own.js) */
const orb=(n,x='',name='',from=null)=>{const o=from!=null&&Own.sign(name,from);if(o)return`<span class="orb" data-t="${o[2]}" style="${orbVars(o[0])}">${o[1]}${x}</span>`;const k=HUES[n]?n:'app',c=name?tone(k,name):k;return`<span class="orb" data-t="${HUES[c][1]}" style="${orbVars(c)}">${k=='app'&&name?mono(name):glyph(n)}${x}</span>`};
/* a website whose sign another one before it already has gets its letter */
const linkSign=x=>S.links.find(l=>l.i==x.i)==x?x.i:'app';
const guess=(n,d)=>[[/mail|outlook/i,'mail'],[/insta|photo|camera/i,'camera'],[/youtube|video|netflix|twitch/i,'play'],[/music|spotify|tiktok/i,'music'],[/facebook|linkedin/i,'users'],[/whatsapp|phone/i,'phone'],[/^x$|reddit|discord|chat|messenger/i,'chat'],[/game|steam/i,'game'],[/code|editor/i,'code'],[/browser|chrome|edge|firefox/i,'globe']].find(r=>r[0].test(n))?.[1]||d;
const C={Navy:'#1a2750',Violet:'#3b2063',Teal:'#0f4a4a',Rose:'#5a1f3d',Amber:'#5c3510',Gray:'#2b2f3a'},HUE={Navy:230,Violet:266,Teal:176,Rose:336,Amber:30,Gray:220},SHAPES=['Waves','Circles','Triangles','Plain'];

/* The windows this desktop has. w/h: first size. one: only one can be open. */
const W={
 tasks:{n:'Tasks',i:'check',w:640,h:600,one:1},cal:{n:'Calendar',i:'cal',w:900,h:620,one:1},notes:{n:'Notes',i:'note',w:820,h:560,one:1},files:{n:'Files',i:'folder',w:900,h:640},
 calc:{n:'Calculator',i:'calc',w:330,h:560,one:1,s:'tudományos számológép számolás szinusz gyök hatvány scientific calculator'},apps:{n:'Apps',i:'grid',w:680,h:520,one:1},links:{n:'Social and websites',i:'users',w:560,h:520,one:1},ws:{n:'Workspaces',i:'layers',w:680,h:560,one:1},
 settings:{n:'Settings',i:'tune',w:900,h:640,one:1},text:{n:'Text file',i:'text',w:620,h:480,hid:1},image:{n:'Picture',i:'image',w:720,h:540,hid:1},
 space:{n:'Storage',i:'pie',w:820,h:640,one:1,s:'helyfoglalás hely takarítás lemez letöltések rendezése disk space cleanup tidy downloads'},   /* js/space.js */
 time:{n:'Timer and alarm',i:'timer',w:600,h:600,one:1,s:'időzítő ébresztő stopper visszaszámláló óra timer alarm stopwatch countdown'},   /* js/time.js */
 clip:{n:'Clipboard history',i:'clip',w:560,h:620,one:1,s:'vágólap előzmények másolás beillesztés clipboard copy paste'},use:{n:'Screen time',i:'hour',w:640,h:680,one:1,s:'képernyőidő gépidő használat statisztika screen time usage'},   /* js/watch.js */
 vol:{n:'Volume by program',i:'vol',w:520,h:620,one:1,s:'hangerő keverő némítás hang program volume mixer sound mute'},   /* js/mixer.js */
 game:{n:'Game mode',i:'game',w:560,h:680,one:1,s:'játék mód gaming fps game mode'}};   /* js/game.js */
/* App links are the ones these programs register on Windows. Chrome registers none. */
const PRE=[{n:'Discord',i:'chat',l:'discord://',u:'https://discord.com/app',x:''},{n:'Steam',i:'game',l:'steam://open/main',u:'https://store.steampowered.com/',x:''},{n:'Chrome',i:'globe',l:'',u:'',x:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'},{n:'Spotify',i:'music',l:'spotify:',u:'https://open.spotify.com/',x:''},{n:'VS Code',i:'code',l:'vscode://',u:'https://vscode.dev/',x:''}];
/* shortcuts to things outside this page: Windows' own File Explorer and the Claude app */
const SYS={explorer:{n:'File Explorer',i:'drive'},claude:{n:'Claude',i:'ask'},
 wset:{n:'Windows Settings',i:'gear',x:'ms-settings:',w:'gépház beállítások settings',same:['settings','gephaz','beallitasok']},taskmgr:{n:'Task Manager',i:'pulse',x:'%windir%\\System32\\Taskmgr.exe',e:'Taskmgr',w:'taskmgr'},
 control:{n:'Control Panel',i:'panel',x:'shell:ControlPanelFolder',e:'explorer'},bin:{n:'Windows Recycle Bin',i:'trash',x:'shell:RecycleBinFolder',e:'explorer',w:'windows lomtár kuka recycle bin'},dl:{n:'Downloads',i:'download',x:'shell:Downloads',e:'explorer',w:'letöltés mappa download folder'},
 display:{n:'Display settings',i:'gear',x:'ms-settings:display',w:'képernyő felbontás monitor fényerő'},sound:{n:'Sound settings',i:'gear',x:'ms-settings:sound',w:'hangerő mikrofon hangszóró volume'},bt:{n:'Bluetooth settings',i:'gear',x:'ms-settings:bluetooth',w:'eszközök'},net:{n:'Network settings',i:'gear',x:'ms-settings:network',w:'wifi wi-fi internet hálózat'},
 progs:{n:'Installed programs',i:'gear',x:'ms-settings:appsfeatures',w:'program eltávolítása uninstall telepített alkalmazások'},wu:{n:'Windows Update',i:'gear',x:'ms-settings:windowsupdate',w:'frissítés'}};
const PLACES=[['shell:Downloads','Downloads','download'],['shell:Personal','Documents','text'],['shell:My Pictures','Pictures','image'],['shell:Desktop','Desktop','desk'],['shell:MyComputerFolder','This PC','drive']];
const SYSD={root:'My files',desk:'Desktop',docs:'Documents',pics:'Pictures',dl:'Downloads'},SYSI={root:'folder',desk:'desk',docs:'text',pics:'image',dl:'download'};
const KEYS={search:'Ctrl+K',start:'Alt+S',settings:'Alt+I',lock:'Alt+L',desk:'Alt+M',only:'Alt+H',next:'Alt+Q',close:'Alt+W',max:'Alt+Shift+ArrowUp',down:'Alt+Shift+ArrowDown',left:'Alt+Shift+ArrowLeft',right:'Alt+Shift+ArrowRight',full:'Alt+Enter',claude:'Alt+C',clip:'Alt+V'};
/* Settings that "Reset settings" puts back */
const DEF=()=>({mode:'dark',style:'drops',wall:'drops',wauto:'off',acc:'auto',col:C.Navy,shape:'Waves',dim:0,usePic:false,full:true,top:false,clbar:true,runbar:true,ilook:'color',glass:50,size:1,motion:true,
 icon:'m',side:'bottom',sp:true,bub:true,ckfont:'auto',cksize:100,ckw:'auto',ckc:'auto',cke:'auto',ckl:'auto',ckp:'auto',cksec:false,spside:'right',spbig:true,sprem:false,mus:'sp',ytsh:false,ytrep:0,ytvol:70,hide:false,wgclk:true,wgdat:true,wgimp:true,wgwx:true,wgwxl:true,wgpc:true,wgcal:false,wgnote:false,wgmus:false,wgtim:false,wgscr:false,wglock:false,dbl:false,lang:'hu',h12:false,
 ntOn:true,ntDue:true,dnd:false,tmsnd:'bell',tmvol:70,tmsnz:5,clip:false,clkeep:7,scr:true,stlim:0,gm:true,gmbg:true,gmnt:true,gmlow:true,hot:'lt',deskup:true,edgebar:true,peek:true,ntwin:true,twin:'full',own:true,lockStart:false,lockMin:0,boot:[],keys:{...KEYS}});
/* what a saved look holds: js/looks.js */
const LOOK=['mode','style','wall','usePic','dim','acc','ilook','glass','bub','icon','side','ckfont','cksize','ckw','ckc','cke','ckl','ckp','cksec','wauto','wtm','wwx','wgclk','wgdat','wgimp','wgwx','wgwxl','wgpc','wgcal','wgnote','wgmus','wgtim','wgscr','wgp','wgs','wgz','wgt'];
const WTM={m:'dunes',d:'drops',e:'sand',n:'night'},WWX={clear:'drops',cloud:'mist',rain:'ribbon',snow:'silk',storm:'glow',night:'night'},WGS=['wx','pc','cal','note','mus','tim','scr'];
/* the letters of the clock: name, font, whether the digits need their usual width */
const CKF={auto:['As the style',''],modern:['Modern','Inter'],round:['Rounded','Nunito'],soft:['Soft','Outfit'],tall:['Tall','Oswald'],classic:['Classic','Playfair Display'],mono:['Typewriter','JetBrains Mono'],digital:['Digital','Orbitron'],hand:['Handwritten','Pacifico']};
const ACC={auto:'Match the background',blue:216,purple:266,pink:332,red:4,orange:26,green:146,teal:180};
const OPT={style:Object.keys(STYLES),wall:Object.keys(WALLS),acc:Object.keys(ACC),mode:['dark','light','auto','sun'],wauto:['off','time','wx'],size:[.9,1,1.15,1.3],ilook:['color','dark','tint','clear'],icon:['s','m','l'],side:['bottom','top','left','right'],lang:['hu','en'],lockMin:[0,5,15,30],hot:['lt','tab','f1','off'],twin:['full','clock','bg','off'],tmsnd:['bell','soft','beep'],tmsnz:[5,10,15],clkeep:[1,7,30,0],stlim:[0,2,3,4,6,8],spside:['right','left'],mus:['sp','yt'],ytrep:[0,1,2],ckfont:Object.keys(CKF),ckw:['auto','100','300','500','800'],ckc:['auto','accent',...Object.keys(ACC).slice(1)],cke:['auto','plain','fade','glow'],ckl:['auto','line','stack'],ckp:['auto','top','mid','low']};

/* the city of the weather widget: a name, what it belongs to, and its place on the map */
const cityOf=c=>{const n=String(c?.n??'').trim().slice(0,80),la=c?.la,lo=c?.lo;return n&&typeof la=='number'&&typeof lo=='number'&&Math.abs(la)<=90&&Math.abs(lo)<=180?{n,a:String(c.a??'').slice(0,120),la:+la.toFixed(2),lo:+lo.toFixed(2)}:null};
/* Accepts what any earlier version (or a backup file) saved and returns clean data. */
/* until 5.31 one switch showed the clock, the date and the important tasks together */
function split_(o){if('wid' in o&&!('wgclk' in o)){const on=o.wid!==false;o={...o,wgclk:on,wgdat:on&&o.ckdate!==false,wgimp:on&&o.cktask!==false}}return o}
function norm(o){
 o=o&&typeof o=='object'?split_(o):{};const first=o.v!==3;
 const A=k=>Array.isArray(o[k])?o[k].filter(x=>x!=null):[],str=(s,n=500)=>String(s??'').slice(0,n),okId=s=>typeof s=='string'&&/^[a-z0-9]{1,20}$/.test(s),icon=(i,n,d)=>PICK.includes(i)?i:guess(n,d);
 const ids=()=>{const seen=new Set();return x=>{let i=okId(x.id)&&!seen.has(x.id)?x.id:uid();seen.add(i);return i}},num=(v,d)=>Number.isFinite(Number(v))&&v!==null&&v!==''?Number(v):d;
 const N={v:3};let id=ids();
 N.tasks=A('tasks').map(x=>({id:id(x),t:str(x.t),d:/^\d{4}-\d\d-\d\d$/.test(x.d)?x.d:'',done:!!x.done,p:[1,2].includes(x.p)?x.p:0})).filter(x=>x.t);
 id=ids();N.notes=A('notes').map(x=>{if(typeof x!='string')return{id:id(x),title:str(x.title),body:str(x.body,2e5),pin:!!x.pin,at:num(x.at,Date.now())};const i=x.indexOf('\n'),f=i<0?x:x.slice(0,i),ok=f.length<=60;return{id:uid(),title:ok?f:'',body:ok?(i<0?'':x.slice(i+1)):x,pin:false,at:Date.now()}});
 id=ids();N.apps=A('apps').map(x=>typeof x=='string'?{n:x}:x).map(x=>({id:id(x),n:str(x.n,80),u:Launcher.cleanUrl(x.u),l:Launcher.cleanLink(x.l),x:str(x.x,500),i:icon(x.i,str(x.n),'app'),ok:!!x.ok})).filter(x=>x.n);
 id=ids();N.links=A('links').map(x=>Array.isArray(x)?{n:x[0],u:x[1]}:x).map(x=>({id:id(x),n:str(x.n,80),u:Launcher.cleanUrl(x.u),i:icon(x.i,str(x.n),'globe')})).filter(x=>x.n&&x.u);
 id=ids();N.files=A('files').map(x=>({id:id(x),n:str(x.n,120),path:str(x.path,1000)})).filter(x=>x.n&&x.path);
 id=ids();N.yt=A('yt').slice(0,300).map(x=>({id:id(x),k:x.k=='l'?'l':'v',y:str(x.y,70),n:str(x.n,200),a:str(x.a,100)})).filter(x=>/^[\w-]{11,70}$/.test(x.y));
 /* timers, alarms, stopwatch: js/time.js */
 id=ids();N.tmr=A('tmr').slice(0,8).map(x=>({id:id(x),n:str(x.n,60),ms:clamp(num(x.ms,0),0,359999e3),end:Math.max(0,num(x.end,0)),left:Math.max(0,num(x.left,0))})).filter(x=>x.ms>=1000&&(x.end||x.left));
 id=ids();N.alm=A('alm').slice(0,30).filter(x=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x.t)).map(x=>({id:id(x),t:x.t,n:str(x.n,60),d:[0,1,2,3,4,5,6].filter(i=>Array.isArray(x.d)&&x.d.includes(i)),on:!!x.on,at:Math.max(0,num(x.at,0)),z:Math.max(0,num(x.z,0))}));
 {const w=o.sw&&typeof o.sw=='object'?o.sw:{};N.sw={at:clamp(num(w.at,0),0,Date.now()),acc:Math.max(0,num(w.acc,0)),laps:(Array.isArray(w.laps)?w.laps:[]).slice(0,99).map(v=>num(v,0))}}
 id=ids();{const seen=new Set();N.gms=A('gms').slice(0,60).map(x=>({id:id(x),e:str(x.e,80).toLowerCase(),n:str(x.n,80)||str(x.e,80),on:x.on!==false})).filter(x=>x.e&&!seen.has(x.e)&&seen.add(x.e))}   /* js/game.js */
 id=ids();N.ws=o.v>=2?A('ws').map(x=>({id:id(x),n:str(x.n,80),items:Array.isArray(x.items)?x.items.map(String):[]})).filter(x=>x.n):[['Work',['Editor','Mail']],['Study',['Browser']],['Relax',['Music','Games']]].map(([n,l])=>({id:uid(),n,items:N.apps.filter(a=>l.includes(a.n)).map(a=>a.id)}));
 /* first time in version 3: add the ready-made programs, or complete ones with the same name */
 if(first)for(const p of PRE){const a=N.apps.find(a=>a.n.toLowerCase()==p.n.toLowerCase());if(a){a.l=a.l||p.l;a.u=a.u||p.u;a.x=a.x||p.x}else N.apps.push({id:uid(),ok:false,...p})}
 /* settings */
 const D=DEF();for(const k in D)N[k]=typeof D[k]=='boolean'?(k in o?!!o[k]:D[k]):OPT[k]?(OPT[k].includes(o[k])?o[k]:D[k]):D[k];
 N.col=Object.values(C).includes(o.col)?o.col:C.Navy;N.shape=SHAPES.includes(o.shape)?o.shape:'Waves';N.dim=clamp(num(o.dim,0),0,80);N.cksize=clamp(Math.round(num(o.cksize,100)),50,150);N.glass=clamp(Math.round(num(o.glass,50)),0,100);
 N.tmvol=clamp(Math.round(num(o.tmvol,70)),0,100);N.ytvol=clamp(Math.round(num(o.ytvol,70)),0,100);
 N.boot=A('boot').map(String);N.keys={...KEYS};for(const k in KEYS)if(typeof o.keys?.[k]=='string'&&o.keys[k].length<40)N.keys[k]=o.keys[k];for(const[f,alt]of[['full','Ctrl+Alt+F'],['claude','Alt+Shift+C'],['clip','Alt+Shift+V'],['only','Alt+Shift+H']])if(Object.keys(KEYS).some(k=>k!=f&&N.keys[k]==N.keys[f]))N.keys[f]=alt;
 N.pin=/^[0-9a-f]{8}:[0-9a-f]{64}$/.test(o.pin)?o.pin:'';N.locked=!!o.locked;N.cur=str(o.cur,20);N.fview=o.fview=='list'?'list':'grid';N.fsort=['n','at','k'].includes(o.fsort)?o.fsort:'n';N.due=str(o.due,10);
 N.psort=/^-?(n|at|k|z)$/.test(o.psort)?o.psort:'n';N.phid=!!o.phid;N.tidyno=[...new Set(A('tidyno').filter(k=>/^(pic|vid|mus|doc|ins|zip)$/.test(k)))];
 N.ev=Ev.cleanAll(o.ev);N.calv=['m','w','d'].includes(o.calv)?o.calv:'m';N.rem=clamp(num(o.rem,0),0,Date.now());
 N.use={};for(const[k,v]of Object.entries(o.use&&typeof o.use=='object'?o.use:{}).slice(0,300))if(Array.isArray(v)&&v[0]>0&&Number.isFinite(v[0])&&Number.isFinite(v[1]))N.use[k.slice(0,400)]=[v[0],v[1]];
 /* virtual files: folders, texts, pictures (picture data lives under its own key) */
 id=ids();N.fs=A('fs').filter(x=>['dir','txt','img'].includes(x.k)&&!SYSD[x.id]).map(x=>({id:id(x),n:str(x.n,120)||'?',k:x.k,p:str(x.p,20)||'docs',b:x.k=='txt'?str(x.b,5e5):'',at:num(x.at,Date.now()),del:num(x.del,0)}));
 const by=new Map(N.fs.map(x=>[x.id,x]));for(const x of N.fs){let p=x.p,n=0;while(!SYSD[p]&&by.has(p)&&p!=x.id&&n++<200)p=by.get(p).p;if(!SYSD[p])x.p='docs'}
 /* desktop: which shortcuts, where, and the open windows */
 N.desk=Array.isArray(o.desk)?[...new Set(o.desk.map(String))]:['win:files','win:tasks','win:cal','win:notes','win:calc','win:settings','trash','sys:explorer','sys:claude',...PRE.map(p=>'app:'+N.apps.find(a=>a.n.toLowerCase()==p.n.toLowerCase())?.id).filter(k=>!k.endsWith('undefined'))];
 /* new in 4.2: two shortcuts, added once to a desktop saved earlier. deskKeys() places them after everything else, so nothing moves */
 if(o.sk!==1)for(const k of['sys:explorer','sys:claude'])if(!N.desk.includes(k))N.desk.push(k);N.sk=1;
 /* what stands on another screen: js/screens.js. 5.41 kept it in scr, the name of the switch for screen time */
 N.mon={};for(const[k,v]of Object.entries([o.mon,o.scr].find(x=>x&&typeof x=='object')||{}))if(Number.isInteger(v)&&v>0&&v<10&&(/^(wg|no):/.test(k)||N.desk.includes(k)||N.fs.some(f=>'fs:'+f.id==k)))N.mon[k]=v;
 /* 5.40 had only the background and the clock there; that was what it started with */
 if(o.tw!==1&&N.twin=='clock')N.twin='full';N.tw=1;
 N.pos={};for(const[k,v]of Object.entries(o.pos||{}))if(v&&Number.isInteger(v.c)&&Number.isInteger(v.r)&&v.c>=0&&v.r>=0)N.pos[k]={c:v.c,r:v.r};
 const ST=['n','max','l','r','tl','tr','bl','br'],geo=(x,a)=>({x:num(x.x,60),y:num(x.y,40),w:Math.max(280,num(x.w,W[a].w)),h:Math.max(200,num(x.h,W[a].h)),st:ST.includes(x.st)?x.st:'n'});
 /* widgets: distance from the left (r: right) and the top (b: bottom) edge of the desktop */
 N.wgp={};N.wgz={};N.wgt={};for(const k of['clk','dat','imp',...WGS]){if(/^[sl]$/.test(o.wgz?.[k]))N.wgz[k]=o.wgz[k];if(o.wgt?.[k]=='accent'||o.wgt?.[k]!='auto'&&Object.hasOwn(ACC,o.wgt?.[k]))N.wgt[k]=o.wgt[k];const v=o.wgp?.[k];if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y))N.wgp[k]={r:!!v.r,b:!!v.b,x:v.x,y:v.y}}for(const[k,v]of Object.entries(o.wgp||{}))if(/^(clk|dat)[1-9]$/.test(k)&&v&&Number.isFinite(v.x)&&Number.isFinite(v.y))N.wgp[k]={r:!!v.r,b:!!v.b,x:v.x,y:v.y};N.wgs=!!o.wgs;N.wcity=cityOf(o.wcity);{const pick=(d,v)=>Object.fromEntries(Object.keys(d).map(k=>[k,OPT.wall.includes(v?.[k])?v[k]:d[k]]));N.wtm=pick(WTM,o.wtm);N.wwx=pick(WWX,o.wwx)}if(N.wauto!='off')N.usePic=false;N.wgn=str(o.wgn,20);
 id=ids();N.looks=A('looks').filter(x=>x.s&&typeof x.s=='object').slice(0,24).map(x=>({...x,s:split_(x.s)})).map(x=>{const l=LOOK.filter(k=>k in x.s),q=norm({v:3,...Object.fromEntries(l.map(k=>[k,x.s[k]]))});return{id:id(x),n:str(x.n,40)||'?',s:Object.fromEntries(l.map(k=>[k,q[k]]))}});
 N.geo={};for(const[a,v]of Object.entries(o.geo||{}))if(W[a]&&v)N.geo[a]=geo(v,a);
 id=ids();N.wins=A('wins').filter(x=>W[x.app]).slice(0,40).map(x=>({id:id(x),app:x.app,a:x.a&&typeof x.a=='object'?{...(x.a.dir?{dir:str(x.a.dir,1000)}:{}),...(x.a.id?{id:str(x.a.id,20)}:{}),...(x.a.cat?{cat:str(x.a.cat,20)}:{})}:{},...geo(x,x.app),z:num(x.z,1),min:!!x.min}));
 id=ids();N.log=A('log').slice(0,50).map(x=>({id:id(x),k:str(x.k,300),p:x.p&&typeof x.p=='object'?x.p:{},go:str(x.go,40),at:num(x.at,Date.now()),read:!!x.read}));
 return N}
const FRESH=()=>({tasks:[{t:'Internetszámla befizetése',d:T(1)},{t:'Fényképek mentése',d:T(3)}],notes:['Ötletek'],apps:[],links:[['Facebook','https://www.facebook.com'],['Instagram','https://www.instagram.com'],['YouTube','https://www.youtube.com'],['TikTok','https://www.tiktok.com'],['X','https://x.com'],['Reddit','https://www.reddit.com'],['WhatsApp','https://web.whatsapp.com'],['Gmail','https://mail.google.com']]});

/* ---- storage. 'dm3' is this version; 'dm' is what the earlier version saved and is only read, never changed ---- */
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return false}};
const parse=s=>{try{return JSON.parse(s)}catch(e){return null}},mem={};
Pics.load();
let S,pic=get('dm-pic')||'';
{const now=get('dm3'),o=parse(now),old=parse(get('dm'));if(now&&!o)put('dm3-damaged',now);
 S=o?norm(o):norm(old?{...FRESH(),...old}:{...FRESH(),ws:[],v:2,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches})}
if(!pic)S.usePic=false;
/* the open windows of another screen are kept apart (js/screens.js) */
if(SCR)S.wins=norm({...S,wins:parse(get('dm-wins'+SCR))||[]}).wins;
let lateSave=0,warned=false;
/* ---- the same page can be open twice: as the Windows app and beside a chat ----
   Both save to the same place. So before saving, and when the other one saved, its changes are taken over
   one by one: what only one of the two changed is kept. The open windows belong to each copy alone. */
let seen=get('dm3'),base=JSON.stringify(S);
/* _v in the saved text: who saved, for the n-th time, and which saves of the other copies it had seen */
const ME=uid(),hist=new Map([[0,base]]);let nth=0,saw={},theirs=null;const learn=v=>{if(v?.me)saw={...saw,...Object.fromEntries(Object.entries(v.saw||{}).filter(([k,n])=>k!=ME&&!(saw[k]>n)).slice(-8)),...(v.me==ME||saw[v.me]>v.n?{}:{[v.me]:v.n})}};learn(parse(seen)?._v);
const J_=JSON.stringify,OWN=new Set(['wins','geo','cur','calv']),recs=a=>Array.isArray(a)&&a.every(x=>x&&typeof x=='object'&&x.id);
function mergeList(b,m,t){const M=l=>new Map(l.map(x=>[x.id,x])),B=M(b),C=M(m),D=M(t),ids=l=>l.map(x=>x.id).join('|'),out=[],mineFirst=ids(b)!=ids(m);
 const one=id=>{const x=C.get(id),y=D.get(id),z=B.get(id);if(x&&y){if(z&&J_(x)==J_(z)&&J_(x)!=J_(y)){for(const k in x)delete x[k];Object.assign(x,y)}return x}if(x)return!z||J_(x)!=J_(z)?x:null;return z?null:y};
 for(const id of new Set(mineFirst?[...C.keys(),...D.keys()]:[...D.keys(),...C.keys()])){const x=one(id);if(x)out.push(x)}return out}
function merge(b,m,t){for(const k in t){if(OWN.has(k))continue;const B=J_(b[k]),M=J_(m[k]),Y=J_(t[k]);if(M===Y||Y===B)continue;
  if(recs(m[k])&&recs(t[k]))m[k]=mergeList(recs(b[k])?b[k]:[],m[k],t[k]);
  else if(M===B)m[k]=t[k];
  else if(m[k]&&t[k]&&typeof m[k]=='object'&&!Array.isArray(m[k])&&!Array.isArray(t[k])){const o=b[k]||{};for(const i of new Set([...Object.keys(o),...Object.keys(t[k])]))if(J_(m[k][i])===J_(o[i])){if(i in t[k])m[k][i]=t[k][i];else delete m[k][i]}}}}
/* true when the other copy had saved something new */
function takeOver(){const raw=get('dm3');if(raw===seen||!raw)return false;const o=parse(raw);seen=raw;if(!o)return false;const v=o._v,T=norm(o),k=v?.saw?.[ME]??0;let b=parse(base)||{};
 /* both saved at the same moment: compare with what the other one really knew, and save again so that it gets the rest */
 const both=!!v&&k<nth;if(both){b=parse(hist.get(k)||[...hist.values()][0]);if(theirs)for(const i in theirs)if(recs(theirs[i])&&recs(b[i])){const h=new Set(b[i].map(r=>r.id));b[i].push(...theirs[i].filter(r=>!h.has(r.id)))}}
 theirs=parse(J_(T));merge(b,S,T);learn(v);base=J_(S);if(both){clearTimeout(lateSave);lateSave=setTimeout(save,40+Math.random()*160)}return true}
function save(){clearTimeout(lateSave);lateSave=0;const other=takeOver();clearTimeout(lateSave);lateSave=0;/* what belongs to each copy alone: another screen leaves what the main window saved */
 const own_={};if(SCR){const o=parse(seen)||{};for(const k of OWN)if(k in o)own_[k]=o[k];put('dm-wins'+SCR,J_(S.wins))}
 const state=J_(S),now=J_({...S,...own_,_v:{me:ME,n:nth+1,saw}}),ok=put('dm3',now);if(ok){seen=now;base=state;hist.set(++nth,state);hist.delete(nth-12)}if(other)setTimeout(otherCopy);if(!ok&&!warned){warned=true;say(t('This browser could not save. Export a backup in Settings.'))}if(ok)warned=false;return ok}
const saveSoon=()=>{clearTimeout(lateSave);lateSave=setTimeout(save,300)};
/* pictures in the virtual folders */
const blob=id=>mem[id]||get('dm-f-'+id)||'',putBlob=(id,d)=>put('dm-f-'+id,d),dropBlob=id=>{delete mem[id];put('dm-f-'+id,null)};
/* half-typed fields survive a reload */
const DR=parse((()=>{try{return sessionStorage.getItem('dm-dr')}catch(e){}})())||{},draft=(k,v)=>{v==null||v===''?delete DR[k]:DR[k]=v;try{sessionStorage.setItem('dm-dr',JSON.stringify(DR))}catch(e){}};
/* whole state, for undo of an import or a reset */
const snap=()=>({s:JSON.stringify(S),pic,blobs:Object.fromEntries(S.fs.filter(f=>f.k=='img').map(f=>[f.id,blob(f.id)]))});
function restore(x){for(const f of S.fs)if(f.k=='img')dropBlob(f.id);S=norm(parse(x.s));pic=x.pic||'';let ok=put('dm-pic',pic||null);for(const[i,d]of Object.entries(x.blobs))if(!putBlob(i,d)){mem[i]=d;ok=false}if(!pic)S.usePic=false;return save()&&ok}
