'use strict';
/* =====================================================================
   PICTURE THEMES: a style with a picture instead of a drawn background.

   The colors and shapes are part of the program (WALLS in js/wall.js,
   css/styles.css), the picture may not be: then it is added from a theme
   file and kept on this computer only (dm-th-<name>). A theme without
   its picture is not offered anywhere.

   A theme file is JSON: {app:'desktop-manager-theme',key,src,thumb},
   and {lsrc,lthumb} when light mode has a picture of its own.
   ===================================================================== */
const Pics=(()=>{
 const OK=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/,fits=(s,n)=>typeof s=='string'&&s.length<n&&OK.test(s),good=o=>fits(o?.src,4e6)&&fits(o.thumb,2e5)&&(o.lsrc==null||fits(o.lsrc,4e6)&&fits(o.lthumb,2e5)),
  only=o=>({src:o.src,thumb:o.thumb,...(o.lsrc?{lsrc:o.lsrc,lthumb:o.lthumb}:{})});
 const want=k=>Object.hasOwn(WALLS,k)&&!!WALLS[k].pic,has=k=>!WALLS[k].pic||!!PICS[k],offer=()=>{OPT.style=Object.keys(STYLES).filter(has);OPT.wall=Object.keys(WALLS).filter(has)};
 /* called by js/data.js before it reads the settings */
 const load=()=>{for(const k in WALLS)if(want(k)&&!PICS[k]){const o=parse(get('dm-th-'+k));if(good(o))PICS[k]=only(o)}offer()};
 async function add(f){let o;try{o=f.size<5e6&&JSON.parse(await f.text())}catch(e){}if(o?.app!='desktop-manager-theme'||!good(o))return say(t('That is not a theme file'));if(!want(o.key))return say(t('This theme needs a newer version of the program.'));
  const v=only(o),kept=put('dm-th-'+o.key,JSON.stringify(v));PICS[o.key]=v;offer();wear(o.key);paint();upd();say(kept?t('Theme added: {n}',{n:t(WALLS[o.key].n)}):t('The picture is too large to keep after closing'))}
 /* a picture theme is about its picture, so it replaces an own one and ends the changing by itself */
 function wear(k){Looks.stop();S.usePic=false;S.style=S.wall=k}
 /* The picture as the screen needs it. A data: address is kept by the browser as text and as a picture for every place that shows it, and a
    picture larger than the screen takes many times the memory. So all places share one short address of one picture that is no larger. */
 let cur={k:'',u:''},plain=false;
 function lite(s){const k=s.length+s.slice(-40)+Math.max(screen.width,screen.height)*(devicePixelRatio||1);if(plain||!s)return s;if(cur.k==k)return cur.u;const old=cur.u;
  try{const[,type,b]=/^data:([\w/+.-]+);base64,(.+)$/.exec(s),f=new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type}),o={k,b:f,u:URL.createObjectURL(f)};cur=o;if(old)setTimeout(()=>URL.revokeObjectURL(old),5000);fit(o);return o.u}catch(e){plain=true;return s}}
 async function fit(o){const i=new Image();if(!await new Promise(r=>{i.onload=()=>r(true);i.onerror=()=>r(false);i.src=o.u})){if(cur==o){plain=true;cur={k:'',u:''};paint()}return}
  const d=devicePixelRatio||1,z=Math.max(screen.width*d/i.naturalWidth,screen.height*d/i.naturalHeight);if(z>.8||cur!=o)return;const w=Math.round(i.naturalWidth*z),h=Math.round(i.naturalHeight*z),c=document.createElement('canvas');i.src='';
  let m;try{m=await createImageBitmap(o.b,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'})}catch(e){return}c.width=w;c.height=h;c.getContext('2d').drawImage(m,0,0);m.close();
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.95));c.width=c.height=1;if(!b||cur!=o)return;o.b=null;const old=o.u;o.u=URL.createObjectURL(b);paint();setTimeout(()=>URL.revokeObjectURL(old),5000)}
 return{load,add,wear,get missing(){return Object.keys(WALLS).some(k=>!has(k))},
  /* the picture on the screen now: the person's own one or that of a theme */
  get now(){if(S.usePic&&pic)return lite(pic);const p=PICS[Looks.wall()];return p?lite(isLight()&&p.lsrc||p.src):''},
  /* where the main thing of the picture is in the window: [left, top, width, height] */
  keep(what='keep'){const k=WALLS[Looks.wall()][what];if(S.usePic&&pic||!k)return null;const s=Math.max(innerWidth/16,innerHeight/9),w=16*s,h=9*s,x=(innerWidth-w)/2,y=(innerHeight-h)/2;return[x+k[0]*w,y+k[1]*h,(k[2]-k[0])*w,(k[3]-k[1])*h]}}
})();
