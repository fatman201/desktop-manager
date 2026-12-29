'use strict';
/* Moving wallpapers, drawn by the graphics card. Each one is a small shader with a light and a dark
   set of colors. They are drawn small and slowly, and stop when nobody can see them. */
/* h: accent hue in light and dark. k: which picture. Six colors each: ground, deep, main, second, warm, light edge */
const WALLS={
 silk:{n:'Silk',k:0,h:[222,226],dark:['#04060f','#0b1d6b','#2453f0','#8f7bff','#ff8f7a','#ffe0c2'],light:['#eef3ff','#b9d3ff','#6aa3ff','#ada2ff','#ff9f8a','#fff1e2']},
 petal:{n:'Glass petals',k:1,h:[338,340],dark:['#12030f','#4a0a3c','#e0246e','#ff6a3d','#ffb03a','#ffe9d6'],light:['#fff4f1','#ffd3d6','#ff6f98','#ff9a6b','#ffc766','#ffffff']},
 night:{n:'Midnight',k:2,h:[204,200],dark:['#000000','#04070c','#0f3f66','#4fb4e8','#e9b48a','#ffffff'],light:['#eef1f5','#d3dbe4','#93bfe0','#57a6dc','#f2b78c','#ffffff']},
 drops:{n:'Drops',k:3,h:[176,172],dark:['#021c22','#04454a','#0aa79a','#2f7df0','#b8f06a','#f2fffb'],light:['#e6fbf6','#a9ece0','#3fcfc0','#6ab0ff','#e4f79a','#ffffff']},
 mist:{n:'Mist',k:4,h:[262,258],dark:['#1b1930','#2b2750','#6f64c9','#c67fb5','#f0a58c','#ffe6d2'],light:['#f4eefc','#d5ccf8','#a596f2','#f3a3cb','#ffc199','#ffffff']},
 dunes:{n:'Horizon',k:5,h:[18,24],dark:['#0b1026','#2a2350','#71406f','#c9605c','#f39a5f','#ffe3b0'],light:['#8cc6ee','#cfe8f5','#ffe1c2','#ffb98c','#e88a62','#fffaf0']},
 ribbon:{n:'Ribbon',k:6,h:[204,198],dark:['#060913','#0e1d3c','#1598f0','#7a5cff','#ff5fa2','#e6fbff'],light:['#f3f6fb','#d3e2f6','#58b8ff','#9b8cff','#ff94c2','#ffffff']},
 glow:{n:'Glow',k:7,h:[318,312],dark:['#160a30','#3b1583','#f23a78','#ff9a3a','#2b62f5','#fff1d6'],light:['#fff2e4','#ffd3c6','#ff8ca9','#ffc56e','#86aeff','#ffffff']},
 sand:{n:'Sand dunes',k:8,h:[28,30],dark:['#0d0b1a','#34203a','#7c3d33','#cf7a3f','#f3ae66','#ffe7c4'],light:['#bcd9e6','#a9715a','#cf9268','#eebd86','#f9dcae','#fffaf0']},
 /* a picture theme. pic: its picture comes from PICS. keep: the part that widgets stay clear of (left, top, right, bottom, of the picture), also: a smaller thing they do not cover if they need not */
 moon:{n:'Moon valley',pic:1,keep:[.612,.19,.808,.45],h:[26,26],dark:['#070b16','#14233d','#34577f','#c98a5c','#f2c6a0','#fff0de'],light:['#e9edf5','#c9d6e6','#7fa3c8','#d79a6b','#f0c49c','#fffaf3']},
 desert:{n:'Desert',pic:1,keep:[.616,.08,.82,.395],also:[.694,.59,.72,.655],h:[17,226],dark:['#0e1630','#262d49','#4a5280','#7d7596','#b9c0d8','#eef0f8'],light:['#7b5c76','#b07577','#d8744a','#f0904a','#a4517a','#fff3e2']}};
/* the pictures {src,thumb} of the picture themes, and {lsrc,lthumb} for light mode if that has its own: from js/theme-*.js, or from a theme file that was added on this computer (js/pics.js) */
const PICS={};
/* a style is the look of the whole desktop (css/styles.css); it brings the wallpaper of the same name */
const STYLES={drops:"600 34px Inter;letter-spacing:-.06em;transform:scaleY(1.2)",sand:"500 35px 'Playfair Display';letter-spacing:-.02em;font-variant-numeric:lining-nums",petal:"300 38px Outfit;letter-spacing:-.05em",night:"100 40px Inter;letter-spacing:-.05em",mist:"300 37px Nunito;letter-spacing:-.04em",dunes:"200 37px Manrope;letter-spacing:-.06em",silk:"200 38px Inter;letter-spacing:-.045em",moon:"200 36px Outfit;letter-spacing:.03em",desert:"300 37px Outfit;letter-spacing:-.02em"};
const Wall=(()=>{
 const FS=`precision highp float;uniform vec2 R;uniform float T,K;uniform vec3 C[6];uniform float L;
 /* A: about one pixel, so every edge is sharp at any size. ed: inside of a shape. shd: a soft shadow with a dark core at the edge; it takes the color of the picture in light mode */
 float A;float ed(float d){return 1.-smoothstep(-A,A,d);}
 vec3 shd(vec3 c,float d,float k){d=max(d,0.);k*=.42*exp(-d*70.)+.58*exp(-d*13.);return c*(1.-k*(1.-mix(vec3(0.),C[2]*.5+.12,L)));}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 silk(vec2 p){
  float a=R.x/R.y;vec2 q=vec2((p.x-.5)*max(a,.9),p.y-.5);
  q=mat2(.93,.36,-.36,.93)*q;
  vec3 c=mix(C[1],C[0],smoothstep(-.1,.62,q.y+q.x*.25));
  c=mix(c,C[2],.55*exp(-3.2*length(q-vec2(-.55,.3))));
  for(int i=0;i<6;i++){float f=float(i),k=f/5.;
   float e=.34-f*.135+(.13-.012*f)*sin(q.x*(1.75+.17*f)+f*1.15+T*(.13+.017*f))+.05*sin(q.x*(3.6-.2*f)-f*2.1-T*.11);
   float d=q.y-e,z=pow(.5+.5*sin(q.x*1.6+f*1.9+T*.11),3.),s=A+.022*z;
   c=shd(c,d,(.62-.2*L)*(1.-.45*z));
   float w=.5+.5*sin(q.x*1.9+f*.9+T*.16);
   vec3 b=mix(C[1],C[2],smoothstep(.0,.55,k+w*.35-.1));
   b=mix(b,C[3],smoothstep(.35,.95,k*.75+w*.45));
   b=mix(b,C[4],smoothstep(.62,1.15,k*.62+(1.-w)*.62));
   float w2=smoothstep(.45,1.,k*.62+(1.-w)*.62);vec3 lo=mix(mix(C[1]*.75,C[3]*.5,w2)+b*.12,mix(b,C[2],.28),L);
   d=min(d,.04);float g=exp(d*5.2);
   vec3 m=mix(lo,b,g);
   m=mix(m,C[5],(.16+.5*w*w)*exp(d*34.)*(1.-.25*L)*(1.-.85*z));
   m+=(.05+.05*L)*sin(d*26.+q.x*3.+f)*g*(1.-L*.6);
   c=mix(c,m,1.-smoothstep(-s,s,d));}
  return c;}
 mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
 /* overlapping glass petals around one point, cropped by the screen */
 vec3 petal(vec2 p){float a=R.x/R.y;vec2 q=vec2((p.x-.5)*a,p.y-.5)-vec2(a>1.?.31*a:.1,a>1.?-.12:-.16);
  vec3 c=mix(C[1],C[0],smoothstep(.1,1.05,length(q)));
  for(int r=0;r<2;r++){float R0=float(r);
   for(int i=0;i<9;i++){float f=float(i),br=sin(T*.42-f*.7-R0*1.3),an=(f+.5*R0)*.698132+T*.018*(1.-1.7*R0)+.25*R0+.035*sin(T*.23+f*1.4);
    vec2 u=rot(an)*q;float L0=(.64-.24*R0)*(1.+.045*br),y=u.y/L0,w=(.235-.05*R0)*(1.+.09*br)*pow(max(sin(3.14159*pow(clamp(y,0.,1.),.72)),0.),.62);
    float yy=clamp(y,0.,1.)+.004,w1=(.235-.05*R0)*(1.+.09*br)*pow(max(sin(3.14159*pow(min(yy,1.),.72)),0.),.62),sl=clamp((w1-w)/(.004*L0),-5.,5.);
    float d=(abs(u.x)-w)/sqrt(1.+sl*sl);if(y<=0.)d=length(u);else if(y>=1.)d=length(u-vec2(0.,L0));
    float m=ed(d),side=u.x/max(w,.001);
    vec3 b=mix(C[2],C[3],smoothstep(.05,.8,y+.18*side+.18*sin(f*2.1)));b=mix(b,C[4],smoothstep(.55,1.1,y+.2*sin(f*1.3+R0)));
    b=mix(b,C[1],(.62-.42*L)*smoothstep(.55,-.75,side)*(1.-.35*y));
    float rim=exp(min(d,0.)*95.)*(.35+.65*smoothstep(-.4,.9,side));
    float yc=clamp(y,.0,.97),dw=length(u-vec2(0.,yc*L0))-(.235-.05*R0)*(1.+.09*br)*pow(max(sin(3.14159*pow(yc,.72)),0.),.62);
    c*=1.-(.34-.13*L)*(1.-m)*smoothstep(-.1,.3,y)*exp(-max(dw,0.)*15.)*(1.-mix(vec3(0.),C[2]*.5+.12,L));
    c=mix(c,b,m*(.60+.24*y));c+=m*C[5]*rim*(.42+.2*L);c+=m*b*.10*smoothstep(.2,1.,side);}}
  c=mix(c,mix(C[4],C[5],.6),.75*exp(-length(q)*17.));return c;}
 /* the lit edge of a dark globe */
 vec3 night(vec2 p){float a=R.x/R.y;vec2 q=vec2((p.x-.5)*a,p.y-.5);float s=max(a,1.);
  vec2 o=vec2(.10*s,-1.42*s*.86-.02);float pu=.5+.5*sin(T*.45),r=1.36*s*.86+.012*sin(T*.2),l=length(q-o),d=l-r,an=(q.x-o.x)/s;
  float lit=(.66+.34*pu)*exp(-pow((an-.17+.13*sin(T*.16))*(2.9-.55*pu),2.));
  vec3 c=mix(C[1],C[0],smoothstep(-.1,.6,d));
  vec3 g=mix(C[3],C[4],smoothstep(-.35,.5,an+.2));g=mix(g,C[2],smoothstep(.0,.35,d));
  float out_=step(0.,d);
  c=mix(c,g,lit*out_*(.62*exp(-d*7.5)+.38*exp(-d*30.)));
  vec3 inn=mix(C[0],C[1],.55);float di=min(d,0.);inn=mix(inn,C[2],.42*lit*exp(di*7.));inn=mix(inn,g,.55*lit*exp(di*42.));
  c=mix(inn,c,smoothstep(-A,A,d));
  c=mix(c,C[5],lit*exp(-abs(d)*300.)*.95);
  c=mix(c,C[5],.35*pow(lit,3.)*exp(-abs(d)*40.));return c;}
 /* drops of clear liquid over a soft ground */
 vec3 ground(vec2 q){float w=.12*sin(q.y*3.+T*.14)+.1*sin(q.x*2.3-T*.12);vec3 c=mix(C[0],C[1],smoothstep(-.7,.6,q.x*.6-q.y+w));
  c=mix(c,C[2],.85*exp(-3.4*dot(q-vec2(.42,-.22),q-vec2(.42,-.22))));c=mix(c,C[3],.8*exp(-4.*dot(q-vec2(-.5,-.42),q-vec2(-.5,-.42))));return mix(c,C[4],.55*exp(-9.*dot(q-vec2(.72,.3),q-vec2(.72,.3))));}
 float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
 float blob(vec2 q){float d=1e3;for(int i=0;i<8;i++){float f=float(i);vec2 o=vec2(.12+.74*sin(f*2.4+.9),.43*cos(f*1.73+.3));if(o.x<-.45&&o.y>-.1)o=vec2(-.18,.52);o+=vec2(.085,.07)*vec2(sin(T*(.21+.017*f)+f*1.7),cos(T*(.18+.013*f)+f*2.3));
   float r=.075+.115*fract(f*.618+.31);d=smin(d,length((q-o)*vec2(1.,1.+.06*sin(T*.33+f)))-r*(1.+.05*sin(T*.27+f*2.)),.15);}return d;}
 vec3 drops(vec2 p){float a=R.x/R.y;vec2 q=vec2((p.x-.5)*a,p.y-.5);if(a<1.)q=q.yx*vec2(1.,1.)*1.0;vec3 c=ground(q);
  float d=blob(q),e=.003;float ds=blob(q+vec2(-.014,.034));ds=max(ds+.012,0.);c*=1.-((.34-.18*L)*exp(-ds*ds*700.)+(.26-.12*L)*exp(-ds*14.))*(1.-mix(C[1]*.5,C[2]*.5,L));
  if(d<.004){vec2 g=vec2(blob(q+vec2(e,0.))-d,blob(q+vec2(0.,e))-d)/e;float t=clamp(-d/.085,0.,1.),h=sqrt(1.-(1.-t)*(1.-t));
   vec3 n=normalize(vec3(g*(1.-t)*1.25,h+.12));vec3 m=ground(q-n.xy*.36*(1.1-h*.4));m=mix(m,C[5],.10+.10*L);
   m*=1.-(.34-.12*L)*pow(1.-t,3.)*smoothstep(-.4,.9,g.y*.8-g.x*.3);
   float sp=pow(max(dot(n,normalize(vec3(-.45,.72,.62))),0.),70.),s2=pow(max(dot(n,normalize(vec3(.55,-.72,.45))),0.),14.);
   m=mix(m,C[5],clamp(sp*.95+s2*.42,0.,1.));m+=C[5]*.30*pow(1.-t,9.);
   c=mix(m,c,1.-ed(d));}
  return c;}
 /* large pale discs that fade into mist */
 vec3 mist(vec2 p){float a=R.x/R.y;vec2 q=vec2((p.x-.5)*a,p.y-.5);if(a<1.)q*=1.25;
  vec3 c=mix(C[1],C[0],smoothstep(-.5,.55,q.y+.12*sin(q.x*1.6+T*.12)));
  for(int i=0;i<5;i++){float f=float(i);vec2 o=vec2(-.78+f*.40+.075*sin(T*.17+f*2.),.20-.16*f+.13*sin(f*2.2)+.055*cos(T*.21+f*1.6));float r=(.50-.052*f)*(1.+.02*sin(T*.19+f));
   vec2 u=rot(.5+f*.55+.16*sin(T*.13+f))*(q-o);float d=length(u)-r,y=u.y/r;
   vec3 b=mix(C[2],C[3],smoothstep(.0,3.2,f+.6*y));b=mix(b,C[4],smoothstep(2.,4.4,f+.8*y));
   float m=ed(d),al=smoothstep(-.75,1.,y);
   c=shd(c,d,(.40-.18*L)*(1.-m)*al*al);
   c=mix(c,b,m*al*.94);c=mix(c,C[5],m*al*.42*exp(min(d,0.)*26.));}
  return c;}
 /* layers of land under a low sun or moon. The land stands still and only the light on it moves: a sharp edge that creeps is seen as jumping */
 vec3 dunes(vec2 p){float a=R.x/R.y;vec2 q=vec2((p.x-.5)*a,p.y-.5);float s=a>1.?1.:.75;vec2 o=vec2((a>1.?.36*a:.22)+.085*sin(T*.055),.2+.03*cos(T*.055));float sw=sin(T*.19);
  vec3 c=mix(mix(C[2],C[3],.35-.35*L),mix(C[1],C[0],smoothstep(.08,.5,q.y)),smoothstep(-.12,.22,q.y));
  float d=length(q-o);c=mix(c,C[5],(.36+.06*sw)*exp(-d*(4.6-.5*sw)));c=mix(c,C[5],ed(d-.0855)*.96);
  for(int i=0;i<6;i++){float f=float(i),k=f/5.;float x=q.x*s;
   float e=.045-f*.092+(.040+.022*f)*sin(x*(2.3-.12*f)+f*2.3)+(.016+.004*f)*sin(x*(5.1-.4*f)+f*4.1);
   float dx=(.040+.022*f)*(2.3-.12*f)*cos(x*(2.3-.12*f)+f*2.3)+(.016+.004*f)*(5.1-.4*f)*cos(x*(5.1-.4*f)+f*4.1);
   float t=q.y-e,m=ed(t/sqrt(1.+dx*dx));c=shd(c,t,(.34-.10*L)*(.35+.65*k)*(1.-m));
   vec3 far=mix(C[2],C[4],.35+.2*L),near=mix(C[1]*.42,C[4]*.92,L);vec3 b=mix(far,mix(C[3],near,smoothstep(.35,1.,k)),smoothstep(0.,.55,k));
   float sx=x+min(t,0.)*1.1*s;dx=(.040+.022*f)*(2.3-.12*f)*cos(sx*(2.3-.12*f)+f*2.3)+(.016+.004*f)*(5.1-.4*f)*cos(sx*(5.1-.4*f)+f*4.1);float lit=smoothstep(-.14,.14,dx*clamp((o.x-q.x)*2.2,-1.,1.)+.05*sw)*(.80+.20*sin(q.x*2.4-T*.34+f*.8));
   vec3 u=mix(b,mix(b,mix(C[1]*.45,C[4]*.74,L),.42+.06*L),1.-lit);t=min(t,0.);u=mix(mix(u,far,.34*(1.-k)+.1),u,exp(t*5.));u=mix(u,C[5],.42*lit*exp(t*60.)*(1.-.4*k));
   c=mix(c,u,m);}
  return c;}
 /* sand dunes in a low sun: sharp crests that wind down to the front, one side lit, the other in shadow, with ripples of the wind */
 vec3 sand(vec2 p){float a=R.x/R.y;vec2 q=vec2((p.x-.5)*a,p.y-.5);float s=a>1.?1.:1.5;vec2 o=vec2(-.30*a,.27);
  vec3 c=mix(mix(C[3],C[4],.6),mix(mix(C[1],C[4],L),C[0],smoothstep(.22,.50,q.y)),smoothstep(.14,.40,q.y));
  float g=length((q-o)*vec2(.75,1.25));float br=sin(T*.24);c=mix(c,mix(C[4],C[5],.35+.4*L),(.60+.07*br)*exp(-(3.6-.35*br)*g));c=mix(c,C[5],(.75+.06*br)*exp(-11.*g));
  for(int i=0;i<5;i++){float f=float(i),k=f/4.,fq=(1.30-.80*k)*s,of=f*.413+.22,x=q.x*fq+of,id=floor(x),v=x-id,hh=h(vec2(id+3.,f+1.)),a0=.60;
   float r=v<a0?v/a0:(1.-v)/(1.-a0),am=(.055+.235*k)*(.62+.6*hh),ba=.155-.098*f-.026*f*f;
   float e=ba+am*pow(r,1.5)+.010*sin(q.x*2.1+f*2.6),xp=(id+a0-of)/fq,yp=ba+am+.010*sin(xp*2.1+f*2.6);
   float t=q.y-e,sl=1.5*am*sqrt(r)*fq/(v<a0?a0:1.-a0),m=ed(t/sqrt(1.+sl*sl));
   c=shd(c,t,(.30-.08*L)*(1.-m)*(.3+.7*k));
   if(t<A*3.){float dy=max(yp-q.y,0.)/am,b1=hh>.45?1.:-1.;
    float xc=xp+am*(.34*dy+.30*b1*sin(dy*2.3)+.10*sin(dy*5.+hh*6.)*dy),sd=(q.x-xc)/am,w=.012+.10*dy*dy;
    float dk=smoothstep(-w,w+.02,sd),cv=exp(-dy*.34)*smoothstep(0.,.42,r);
    vec3 li=mix(mix(C[3],C[4],.45+.25*k),C[5],.16+.10*sin(T*.21+f)),da=mix(C[1],C[2],.62-.30*k),mi=mix(da,li,.46);
    vec3 b=mix(mi,mix(li,da,dk),cv);
    b=mix(b,li,.35*cv*(1.-dk)*exp(-dy*1.6));b=mix(b,C[5],(1.-dk)*cv*.55*exp(-abs(sd)*(26.+14.*k)));b=mix(b,mix(da,C[2],.5),dk*cv*.55*smoothstep(0.,1.4,sd));
    float fr=560.-300.*k,ph=(q.x-xc)*fr*.55+dy*am*fr*.62+2.6*sin(q.x*5.+f*2.+dy*1.7)+1.4*sin(dy*7.+hh*9.);/* the ripples stand still: such fine lines creeping under the grain are seen as twitching */
    float fine=smoothstep(3.2,7.,6.2832/(fr*.8)*R.y);b*=1.+(.02+.085*k)*fine*smoothstep(0.,.22,r)*(1.-.72*dk*cv)*(.62+.38*sin(q.x*7.+dy*4.+f))*(sin(ph)+.35*sin(ph*2.+.8));
    b*=1.+.05*(h(floor(gl_FragCoord.xy)+f)-.5)*k;b*=1.+.085*sin(q.x*1.5-T*.26+f*1.1)*sin(q.y*2.+T*.11+f);/* light and thin clouds pass over the land */
    b=mix(b,mix(mix(C[3],C[4],.6),C[5],.15),.50*(1.-k)*(1.-k));b*=1.-.30*k*(1.-.5*L)*smoothstep(-.12,-.5,q.y);
    c=mix(c,b,m);}
   /* sand that the wind takes off the crests */
   float u=max(t,0.),wv=.5+.5*sin(q.x*4.5-T*.42+f*2.);c=mix(c,C[5],(1.-m)*.16*k*r*r*wv*exp(-u*38.));}
  return c;}
 /* a twisting band of colored glass */
 vec3 ribbon(vec2 p){float a=R.x/R.y;vec2 q=rot(-.32)*vec2((p.x-.5)*a,p.y-.5);if(a<1.)q=rot(-.8)*vec2((p.x-.5)*a,p.y-.5)*1.1;
  vec3 c=mix(C[1],C[0],smoothstep(.0,.85,length(q*vec2(.7,1.2))));
  for(int i=0;i<3;i++){float f=float(i),x=q.x,ph=x*(2.05-.25*f)+f*1.15+T*.105;
   float y0=.13*sin(x*1.5+f*.9+T*.08)-.11+.11*f,tw=cos(ph),aw=sqrt(tw*tw+.016),sg=tw/aw,w=(.25-.045*f)*aw,v=(q.y-y0)/w,d=(abs(v)-1.)*w;
   float m=ed(d),fc=.5+.5*sg;
   vec3 b=mix(C[2],C[3],smoothstep(-.7,.5,x*.6+v*.5*sg+f*.25-.1));b=mix(b,C[4],smoothstep(.1,1.05,x*.62+v*.45*sg+f*.12));
   b=mix(b*mix(.38,.80,L),b,smoothstep(-1.,.75,v*sg*.8+abs(sg)*.55));b=mix(b,C[1],(1.-fc)*(.34-.2*L));
   c=shd(c,d,(.58-.2*L)*(1.-m));
   b=mix(b,C[5],.55*exp(min(d,0.)*85.)+.30*exp(-pow((v*sg-.35)*3.2,2.))*abs(sg));
   c=mix(c,b,m*.97);}
  return c;}
 /* colors melting into each other */
 vec3 glow(vec2 p){float a=max(R.x/R.y,.8);vec2 q=vec2((p.x-.5)*a,p.y-.5);
  q+=.10*vec2(sin(q.y*3.1+T*.19),cos(q.x*2.7-T*.16));q+=.05*vec2(sin(q.y*6.+T*.14+1.),cos(q.x*5.2+T*.12));
  vec2 m1=.13*vec2(sin(T*.17),cos(T*.13)),m2=.12*vec2(cos(T*.15+1.),sin(T*.19));
  vec3 c=mix(C[1],C[0],smoothstep(-.5,.6,q.y*.8-q.x*.35));
  c=mix(c,C[4],.92*exp(-3.6*dot(q-m1-vec2(-.62,.12),q-m1-vec2(-.62,.12))));
  c=mix(c,C[2],.95*exp(-3.9*dot(q-m2-vec2(.12,-.34),q-m2-vec2(.12,-.34))));
  c=mix(c,C[3],.95*exp(-5.*dot(q+m1-vec2(.70,-.26),q+m1-vec2(.70,-.26))));
  c=mix(c,C[4],.55*exp(-6.*dot(q+m2-vec2(.52,.42),q+m2-vec2(.52,.42))));
  return mix(c,C[5],.45*exp(-15.*dot(q-vec2(.50,-.46),q-vec2(.50,-.46))));}
 void main(){A=1.1/R.y;vec2 p=gl_FragCoord.xy/R;vec3 c=K<.5?silk(p):K<1.5?petal(p):K<2.5?night(p):K<3.5?drops(p):K<4.5?mist(p):K<5.5?dunes(p):K<6.5?ribbon(p):K<7.5?glow(p):sand(p);
  gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.);}`;
 let cv=null,gl=null,U={},now=null,to=null,from=null,t0=0,move=false,clock=0,last=0,prev=0,raf=0,bad=false,kind=0,slow=0,seenN=0,rough=0,rate=1,lost=0,tired=false,rest=false,tmb={},fb=null;
 /* the longest side of the moving picture. It starts sharp and goes down only if this computer can't keep up, which is remembered for a week */
 const RES=[2560,1920,1440,960,640],FAST=12,CALM=26;/* at least so many ms between two pictures: every frame of a usual screen, or every second one (32 gave only every third at 71 Hz) */let ri=0,late=0,pace=FAST;
 const keepRes=()=>put('dm-wall',ri||pace!=FAST?JSON.stringify({r:ri,p:pace==FAST?0:1,at:Date.now()}):null),full=()=>Math.max(innerWidth,innerHeight)*(devicePixelRatio||1);
 function smaller(to){do ri++;while(ri<to&&RES[ri]>=full());keepRes();size()}
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
 function start(){{const o=parse(get('dm-wall'));if(o&&RES[o.r]&&Date.now()-o.at<6048e5){ri=Math.min(o.r,2);if(o.p||ri)pace=CALM}}
  cv=document.createElement('canvas');cv.className='wall';const o={alpha:false,antialias:false,depth:false,powerPreference:'low-power'};gl=cv.getContext('webgl2',o)||cv.getContext('webgl',o);
  if(!gl)return bad=true;
  const pr=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(o));return bad=true}gl.attachShader(pr,o)}
  gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(pr,'a'),2,gl.FLOAT,false,0,0);
  for(const k of['R','T','K','C','L'])U[k]=gl.getUniformLocation(pr,k);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv.remove();cv=gl=fb=null;if(raf)cancelAnimationFrame(raf);raf=0;to=now=null;bad=++lost>3;setTimeout(paint,600)});
  addEventListener('resize',()=>{if(cv?.isConnected){size();kick()}});document.addEventListener('visibilitychange',kick)}
 /* a still picture may be sharp; a moving one stays small */
 function size(){if(!gl)return;const d=devicePixelRatio||1,w=innerWidth*d,h=innerHeight*d,k=Math.min(1,(move?RES[ri]:3840)/Math.max(w,h));const a=Math.max(2,Math.round(w*k)),b=Math.max(2,Math.round(h*k));/* a new size empties the canvas: draw at once, or it is black for a moment */if(cv.width!=a||cv.height!=b){cv.width=a;cv.height=b;if(to)draw()}}
 function draw(){const k=Math.min(1,(performance.now()-t0)/500),e=k*k*(3-2*k);now=from?from.map((v,i)=>v+(to[i]-v)*e):to;
  paint_(cv.width,cv.height);if(k>=1)from=null;return k<1}
 /* the picture drawn again at a tiny size: reading back the large one is slow */
 function small(a,b){if(!fb||fb.a!=a||fb.b!=b){const T=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,T);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,a,b,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,T,0);fb={a,b,f,p:new Uint8Array(a*b*4),i:new ImageData(a,b),k:'',at:0}}gl.bindFramebuffer(gl.FRAMEBUFFER,fb.f);paint_(a,b)}
 /* another picture: a copy of the old one fades out over the new one */
 function ghost(box){box.querySelectorAll('.ghost').forEach(e=>e.remove());const g=document.createElement('canvas'),k=Math.min(1,1280/cv.width);g.className='wall ghost';g.width=Math.round(cv.width*k);g.height=Math.round(cv.height*k);paint_(cv.width,cv.height);g.getContext('2d').drawImage(cv,0,0,g.width,g.height);setTimeout(()=>box.append(g));setTimeout(()=>{g.animate([{opacity:1},{opacity:0}],{duration:1100,easing:'ease-in-out'}).onfinish=()=>g.remove()},20)}
 const mark=()=>[kind,to,!from,move?'':clock,innerWidth,innerHeight].join();
 function paint_(w,h){gl.viewport(0,0,w,h);gl.uniform2f(U.R,w,h);gl.uniform1f(U.T,40+clock);gl.uniform3fv(U.C,new Float32Array(now.slice(0,18)));gl.uniform1f(U.L,now[18]);gl.uniform1f(U.K,kind);gl.drawArrays(gl.TRIANGLES,0,3)}
 const seen=()=>!document.hidden&&cv?.isConnected;
 function tick(ms){raf=0;if(!gl||!seen())return;let more=true;
  /* on a slow computer: draw it less often, then smaller, and in the end keep it still */
  if(move&&!from&&!rest&&ms-prev<3000&&document.hasFocus()){const g=ms-prev;slow+=Math.min(500,g);if(g>30)rough++;if(++seenN>=60||slow>5000){const avg=slow/seenN,uneven=rough/seenN;/* uneven frames are seen as twitching even when their average is still good */if(pace==FAST){if(avg>25||uneven>.12){if(++late>1||avg>60){late=0;pace=CALM;keepRes()}}else late=0}else if(ri<2&&full()>1440&&(avg>25||uneven>.12)){if(++late>1||avg>60){late=0;smaller(2)}}else if(avg>40){if(!Glass.lighter()){if(ri<4)smaller(4);else{move=false;tired=true;size()}}}else late=0;slow=seenN=rough=0}}prev=ms;
  if(ms-last>=pace){const s=Math.min(.1,(ms-last)/1000);/* it slows down and speeds up softly; a sudden stop is seen as a twitch */rate=rest?Math.max(0,rate-s/4):Math.min(1,rate+s);if(move)clock+=s*rate*rate*(3-2*rate);last=ms;more=draw()}if(more||move&&(rate||!rest))raf=requestAnimationFrame(tick)}
 function kick(){if(!gl&&!bad&&to&&!cv)return;if(!raf&&gl)raf=requestAnimationFrame(tick)}
 return{
  get bad(){return bad},
  /* come to a stop while another program is in front for long */
  rest(v){if(rest!=v){rest=v;if(!raf)last=prev=performance.now();kick()}},
  /* start fresh after the full look was asked for again */
  wake(){tired=false;ri=0;pace=FAST;keepRes();size();slow=seenN=rough=late=0},get moving(){return move},
  /* a picture covers it: its memory on the graphics card is given back. show() makes it large again */
  free(){setTimeout(()=>{if(gl&&cv&&!cv.isConnected&&cv.width>2){cv.width=cv.height=2}},1500)},
  /* a small copy of what is on the screen now, for js/glass.js */
  copy(x,a,b){if(bad||!gl||!now||!cv.isConnected)return false;const k=mark();
   if(!fb||fb.k!=k||performance.now()-fb.at>2500){small(a,b);gl.readPixels(0,0,a,b,gl.RGBA,gl.UNSIGNED_BYTE,fb.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);fb.k=k;fb.at=performance.now()}
   for(let y=0;y<b;y++)fb.i.data.set(fb.p.subarray((b-1-y)*a*4,(b-y)*a*4),y*a*4);x.putImageData(fb.i,0,0);return true},
  /* a larger copy, for js/skin.js */
  snap(a,b){if(bad||!gl||!to||!cv)return null;const c=document.createElement('canvas');c.width=a;c.height=b;if(!now)now=to;paint_(cv.width,cv.height);c.getContext('2d').drawImage(cv,0,0,a,b);return c},
  /* the same, but fetched in the background: waiting for the graphics card made the moving picture twitch every time */
  glance(a,b,done){if(bad||!gl||!now||!cv.isConnected)return;if(!gl.fenceSync||from)return done();if(fb?.wait)return;const k=mark(),g=gl;small(a,b);const o=g.createBuffer();g.bindBuffer(g.PIXEL_PACK_BUFFER,o);g.bufferData(g.PIXEL_PACK_BUFFER,a*b*4,g.STREAM_READ);
   g.readPixels(0,0,a,b,g.RGBA,g.UNSIGNED_BYTE,0);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.bindFramebuffer(g.FRAMEBUFFER,null);const f=fb,y=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();f.wait=true;let n=0;
   const see=()=>{if(gl!=g||fb!=f)return;const r=g.clientWaitSync(y,0,0);if(r==g.TIMEOUT_EXPIRED&&++n<100)return setTimeout(see,16);g.deleteSync(y);f.wait=false;const ok=r!=g.TIMEOUT_EXPIRED&&r!=g.WAIT_FAILED;if(ok){g.bindBuffer(g.PIXEL_PACK_BUFFER,o);g.getBufferSubData(g.PIXEL_PACK_BUFFER,0,f.p);g.bindBuffer(g.PIXEL_PACK_BUFFER,null)}g.deleteBuffer(o);if(!ok)return;f.k=k;f.at=performance.now();done()};setTimeout(see,16)},
  /* jump to a moment of the motion (for checks) */
  seek(s){clock=s;if(gl&&to){t0=-1e4;draw()}},
  show(box,name,light,motion){if(!cv&&!bad)start();if(bad)return false;
   const p=(WALLS[name]||WALLS.drops)[light?'light':'dark'],n=[...p.flatMap(rgb),light?1:0];move=motion&&!tired;const k2=(WALLS[name]||WALLS.silk).k;if(k2!=kind){if(motion&&to&&cv.isConnected)ghost(box);kind=k2;now=null;to=null}
   if(!to||String(n)!=String(to)){from=motion?now:null;to=n;t0=performance.now()}
   if(cv.parentNode!=box)box.append(cv);size();if(!from){t0=-1e4;draw()}kick();return true},
  /* a small still picture for the settings */
  thumb(name,light){if(PICS[name])return`url("${light&&PICS[name].lthumb||PICS[name].thumb}")`;if(WALLS[name].pic)return this.css(name,light);const id=name+light;if(tmb[id])return tmb[id];if(!cv&&!bad)start();if(bad)return this.css(name,light);
   const o=[kind,now,from,to,clock,t0,cv.width,cv.height];kind=WALLS[name].k;from=null;clock=0;t0=-1e4;to=[...WALLS[name][light?'light':'dark'].flatMap(rgb),light?1:0];cv.width=320;cv.height=200;draw();const u=`url("${cv.toDataURL('image/jpeg',.86)}")`;
   [kind,now,from,to,clock,t0]=o;cv.width=o[6];cv.height=o[7];if(to)draw();return tmb[id]=u},
  css(name,light){const p=(WALLS[name]||WALLS.silk)[light?'light':'dark'];return`radial-gradient(90% 90% at 85% 95%,${p[4]},transparent 60%),radial-gradient(90% 100% at 20% 80%,${p[2]},transparent 70%),linear-gradient(${p[0]},${p[1]})`}}
})();
