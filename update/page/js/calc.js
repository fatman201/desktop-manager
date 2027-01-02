'use strict';
/* =====================================================================
   Calculator: simple keys, or the scientific ones beside them.

   The sum is kept as short text. Apart from digits and + - * / ( ) % it holds
   ^ (power), ! (factorial), ~ (remainder), π, ε (e, the base of ln) and the
   functions below, always with their bracket: 'sin('. cshow() writes it nicely.
   Angles are degrees or radians (CA.rad).
   ===================================================================== */
const CA=Object.assign({e:'',h:[],fresh:false,sci:false,rad:false,inv:false,m:0,ans:0},parse(DR.calc||''));
const csave=()=>draft('calc',JSON.stringify({...CA,inv:false}));
const SUP={'-':'⁻','.':'·',...Object.fromEntries([...'⁰¹²³⁴⁵⁶⁷⁸⁹'].map((c,i)=>[i,c]))},sup=s=>[...s].map(c=>SUP[c]).join('');
const cnum=r=>{const a=Math.abs(r),o={maximumSignificantDigits:12,useGrouping:true};if(!a||a<1e15&&a>=1e-9)return r.toLocaleString(locale(),o);const[m,x]=r.toExponential().split('e');return(+m).toLocaleString(locale(),o)+'×10'+sup(String(+x))};
const cshow=e=>e.replace(/e([+-]?\d+)/g,(m,x)=>'×10'+sup(String(+x)))
 .replace(/\^\(-1\)(?![\^!%])/g,'⁻¹').replace(/\^([23])(?![\d.^!%])/g,(m,d)=>SUP[d])
 .replace(/asin\(/g,'sin⁻¹(').replace(/acos\(/g,'cos⁻¹(').replace(/atan\(/g,'tan⁻¹(').replace(/sqrt\(/g,'√(').replace(/cbrt\(/g,'∛(').replace(/ε/g,'e')
 .replace(/\//g,' ÷ ').replace(/\*/g,' × ').replace(/~/g,' mod ').replace(/(?<=[\d)%.!πe⁻⁰¹²³⁴⁵⁶⁷⁸⁹])-/g,' − ').replace(/-/g,'−').replace(/\+/g,' + ').replace(/\./g,S.lang=='hu'?',':'.');
const CF={
 sin:(x,r)=>!r&&x%180==0?0:zero_(Math.sin(r?x:x%360*Math.PI/180)),cos:(x,r)=>!r&&(x-90)%180==0?0:zero_(Math.cos(r?x:x%360*Math.PI/180)),
 tan:(x,r)=>{const c=CF.cos(x,r);if(!c)throw'dom';return CF.sin(x,r)/c},
 asin:(x,r)=>Math.asin(x)*(r?1:180/Math.PI),acos:(x,r)=>Math.acos(x)*(r?1:180/Math.PI),atan:(x,r)=>Math.atan(x)*(r?1:180/Math.PI),
 ln:x=>x>0?Math.log(x):NaN,log:x=>x>0?Math.log10(x):NaN,sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs};
/* what is left of rounding when the answer is 0, as in sin π */
const zero_=v=>Math.abs(v)<4e-16?0:v;
const fact=v=>{const n=Number(v.toPrecision(12));if(n<0||!Number.isInteger(n))throw'dom';if(n>170)throw'big';let r=1;for(let i=2;i<=n;i++)r*=i;return r};
const good=v=>{if(Number.isNaN(v))throw'dom';if(!Number.isFinite(v))throw'big';return v};
function calc(src){let i=0;const s=src.replace(/\s/g,'');
 const inside=()=>{const v=sum();if(s[i]==')')i++;else if(i<s.length)throw 0;return v};
 const prim=()=>{if(s[i]=='('){i++;return inside()}if(s[i]=='π'){i++;return Math.PI}if(s[i]=='ε'){i++;return Math.E}
  const f=/^([a-z]+)\(/.exec(s.slice(i));if(f&&Object.hasOwn(CF,f[1])){i+=f[0].length;return good(CF[f[1]](inside(),CA.rad))}
  const m=/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;return parseFloat(m[0])};
 const pow=()=>{let v=prim(),p=false;while(s[i]=='%'||s[i]=='!'){if(s[i++]=='%'){v/=100;p=true}else{v=fact(v);p=false}}
  if(s[i]=='^'){i++;const b=un().v;if(v===0&&b<0)throw'zero';
   /* an odd root of a negative number is a real number: (-8)^(1/3) */
   const q=v<0&&!Number.isInteger(b)?Math.round(1/b):0;v=good(q%2&&Math.abs(1/b-q)<1e-9?-((-v)**b):v**b);p=false}return{v,p}};
 const un=()=>{if(s[i]=='-'){i++;const u=un();return{v:-u.v,p:u.p}}if(s[i]=='+'){i++;return un()}return pow()};
 const prod=()=>{let a=un();while(i<s.length&&/[*\/~(πεa-z]/.test(s[i])){const o=s[i];if('*/~'.includes(o))i++;const b=un();if((o=='/'||o=='~')&&b.v===0)throw'zero';a={v:good(o=='/'?a.v/b.v:o=='~'?a.v-b.v*Math.floor(a.v/b.v):a.v*b.v),p:false}}return a};
 const sum=()=>{let a=prod().v;while(s[i]=='+'||s[i]=='-'){const o=s[i++],b=prod(),v=b.p?a*b.v:b.v,r=o=='+'?a+v:a-v;a=Math.abs(r)<Math.max(Math.abs(a),Math.abs(v))*1e-15?0:r}return a};
 const v=sum();if(i<s.length)throw 0;return Number(good(v).toPrecision(12))}
const cwhy=e=>t(e=='zero'?'Can’t divide by zero':e=='dom'?'This has no real result':e=='big'?'The result is too large':'This can’t be calculated yet');
/* more than a plain number */
const cwork=e=>!/^-?[\d.]*(e[+-]?\d+)?$/.test(e);
function cprev(){if(!CA.e||!cwork(CA.e))return'';try{return'= '+cnum(calc(CA.e))}catch(e){return typeof e=='string'?cwhy(e):''}}
const cadd=(e,k)=>e.length<160?e+k:e,END=/[\d.)%!πε]$/,FN=/(asin|acos|atan|sin|cos|tan|ln|log|sqrt|cbrt|abs)\($/;
function ckey(k){let e=CA.e;const op=/[-+*\/^~]$/,f=CA.fresh;
 if(k=='C')e='';else if(k=='B')e=f?'':FN.test(e)?e.replace(FN,''):e.slice(0,-1);
 else if(k=='='){try{const r=calc(e);if(cwork(e)){CA.h.push({e,r});CA.h=CA.h.slice(-20)}CA.e=String(r);CA.ans=r;CA.fresh=true;csave();return drawCalc()}catch(x){if(e)say(cwhy(x));return}}
 else if(k=='sci'){CA.sci=!CA.sci;CA.inv=false;csave();const w=S.wins.find(w=>w.app=='calc');if(w&&w.st=='n'&&!narrow()){const[aw]=area(),to=Math.min(aw-16,CA.sci?Math.max(w.w,660):Math.min(w.w,330));w.x=Math.round(clamp(w.x+(w.w-to)/2,8,Math.max(8,aw-to-8)));w.w=to;place(w);save()}return drawCalc()}
 else if(k=='rad'){CA.rad=!CA.rad;csave();return drawCalc()}
 else if(k=='inv'){CA.inv=!CA.inv;return drawCalc()}
 else if(k=='MC'){CA.m=0;csave();return drawCalc()}
 else if(k=='M+'||k=='M-'){try{CA.m=Number(good(CA.m+calc(e)*(k=='M+'?1:-1)).toPrecision(12));CA.fresh=true;csave();drawCalc()}catch(x){if(e)say(cwhy(x))}return}
 else if(k=='MR'||k=='Ans'){const v=k=='MR'?CA.m:CA.ans,n=v<0?`(${v})`:String(v);e=f||!e||e=='0'?n:cadd(END.test(e)?e+'*':e,n)}
 else if(/[a-z]\($/.test(k))e=f&&e?k+e+')':cadd(e=='0'?'':e,k);         /* after a result the function takes the result */
 else if(k=='*10^')e=(END.test(e=e.replace(/[-+*\/^~]+$/,''))?e:e+'1')+k;
 else if(k=='10^'||k=='ε^')e=f||e=='0'?k:cadd(END.test(e)?e+'*':e,k);
 else if(k=='π'||k=='ε')e=f||e=='0'?k:cadd(e,k);
 else if(k[0]=='^'||k=='!'){if(f&&/^-|e/.test(e))e=`(${e})`;if(op.test(e)&&k[0]=='^')e=e.replace(/[-+*\/^~]+$/,'');if(!END.test(e))return;e=cadd(e,k)}
 else{if(f&&/[\d.(]/.test(k))e='';
  if(/[+*\/~]/.test(k)||k=='-'){if(!e&&k!='-')e='0';if(k=='-'&&/[*\/(^~]$/.test(e));else if(op.test(e))e=e.replace(/[-+*\/^~]+$/,'');if(/\($/.test(e)&&k!='-')return}
  if(/[\d.]/.test(k)&&/[)%!πε]$/.test(e))e+='*';
  if(k=='.'){if(/\d*\.\d*$/.test(e)&&/[\d.]$/.test(e))return;if(!/\d$/.test(e))e+='0'}
  if(k=='%'&&!END.test(e))return;if(k==')'&&((e.match(/\(/g)||[]).length<=(e.match(/\)/g)||[]).length||!END.test(e)))return;
  if(/\d/.test(k)&&/(^|[^\d.])0$/.test(e))e=e.slice(0,-1);e=cadd(e,k)}
 CA.e=e;CA.fresh=false;csave();drawCalc()}
/* a key of the keyboard */
const ckeys=k=>({Enter:'=','=':'=',Backspace:'B',Escape:'C',Delete:'C',',':'.','÷':'/','×':'*'})[k]||(/^[\d.+\-*\/()%]$/.test(k)?k:CA.sci?({'^':'^','!':'!',p:'π',e:'ε',s:'sin(',c:'cos(',t:'tan(',l:'ln(',g:'log(',r:'sqrt(',a:'Ans',m:'~'})[k.toLowerCase()]||'':'');
function drawCalc(){const w=S.wins.find(w=>w.app=='calc');if(!w)return;drawBody(w);const h=els.get(w.id).querySelector('.hist');h.scrollTop=1e6;const d=els.get(w.id).querySelector('.cdisp');d.scrollLeft=1e6}
V.calc=()=>{const b=([l,k=l,c='',n=''])=>`<button data-act="ckey" data-v="${k}" class="${c}" ${n?`aria-label="${esc(t(n))}"`:''}>${l}</button>`,i=CA.inv,x='<i>x</i>',tog=(l,k,on,n)=>`<button data-act="ckey" data-v="${k}" class="op" aria-pressed="${on}" aria-label="${esc(t(n))}">${l}</button>`;
 const sci=()=>`<div class="keys sci">${tog('2nd','inv',i,'More functions')}${tog(CA.rad?'RAD':'DEG','rad',CA.rad,CA.rad?'Angles in radians':'Angles in degrees')}${[['π','π','','Pi'],['e','ε','','Euler’s number'],
  ...(i?[['sin⁻¹','asin('],['cos⁻¹','acos('],['tan⁻¹','atan(']]:[['sin','sin('],['cos','cos('],['tan','tan(']]),['n!','!','','Factorial'],
  i?['e<sup>x</sup>','ε^']:['ln','ln('],i?['10<sup>x</sup>','10^']:['log','log('],i?['∛','cbrt(','','Cube root']:['√','sqrt(','','Square root'],['|x|','abs(','','Absolute value'],
  i?[x+'³','^3','','Cube']:[x+'²','^2','','Square'],i?['<sup>y</sup>√'+x,'^(1/','','Any root']:[x+'<sup>y</sup>','^','','Raise to a power'],['1/'+x,'^(-1)','','One divided by it'],['mod','~','','Remainder'],
  ['MC','MC','m','Clear memory'],['MR','MR','m','Recall memory'],['M+','M+','m','Add to memory'],['M−','M-','m','Subtract from memory'],
  ['×10<sup>x</sup>','*10^','','Times ten to a power'],['Ans','Ans','wide','Last result']].map(b).join('')}</div>`;
 return`<div class="calc${CA.sci?' sc':''}"><div class="ctop"><button data-act="ckey" data-v="sci" aria-pressed="${CA.sci}">${ic('calc')}<span>${t('Scientific')}</span></button>${CA.sci&&CA.m?`<span class="mute small cut">M = ${esc(cnum(CA.m))}</span>`:''}</div><div class="hist" data-scroll>${CA.h.map((h,i)=>`<button data-act="chist" data-n="${i}" class="small mute cut">${esc(cshow(h.e))} = ${esc(cnum(h.r))}</button>`).join('')}</div><output class="cdisp" aria-live="polite">${esc(CA.fresh&&!cwork(CA.e)?cnum(+CA.e):cshow(CA.e)||'0')}</output><p class="cprev mute" >${esc(cprev())}</p><div class="ckeys">${CA.sci?sci():''}<div class="keys">${[['C','C','op','Clear the sum'],['(','('],[')',')'],['⌫','B','op','Delete last'],['7'],['8'],['9'],['÷','/','op'],['4'],['5'],['6'],['×','*','op'],['1'],['2'],['3'],['−','-','op'],['0'],[S.lang=='hu'?',':'.','.'],['%','%'],['+','+','op'],['=','=','p eq']].map(b).join('')}</div></div></div>`};
