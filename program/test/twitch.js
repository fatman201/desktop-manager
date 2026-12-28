'use strict';
/* What is really seen of the moving background while YouTube plays and while another window is in front: the screen is recorded
   and every picture compared with the one before. electron program/test/twitch.js ; own data folder, twitch.json into DM_OUT, about a minute. */
const fs = require('fs'), path = require('path'), os = require('os');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-twitch'), DATA = process.env.DM_DATA = path.join(OUT, 'data');
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true }); process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow, desktopCapturer, session } = require('electron'), R = { runs: [] }, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'twitch.json'), JSON.stringify(R));
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.late = true; save(); app.exit(1) }, 110000);
  try {
    await W(4000); const w = BrowserWindow.getAllWindows()[0]; w.focus(); const js = s => w.webContents.executeJavaScript(s, true);
    const ses = session.fromPartition('rec'); ses.setPermissionRequestHandler((c, p, cb) => cb(true)); ses.setDisplayMediaRequestHandler(async (q, cb) => cb({ video: (await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } }))[0] }));
    const rec = new BrowserWindow({ show: false, webPreferences: { session: ses, backgroundThrottling: false } }); await rec.loadFile(path.join(__dirname, 'rec.html'));
    const rj = s => rec.webContents.executeJavaScript(s, true); R.rec = await rj(`(async()=>{const s=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:75}}),t=s.getVideoTracks()[0],rd=new MediaStreamTrackProcessor({track:t}).readable.getReader(),c=new OffscreenCanvas(96,54),x=c.getContext('2d',{willReadFrequently:true});window.L=[];let old=null;(async()=>{for(;;){const{value:f,done}=await rd.read();if(done)break;/* the left half between the edges: only background is there */x.drawImage(f,f.displayWidth*.30,f.displayHeight*.30,f.displayWidth*.35,f.displayHeight*.4,0,0,96,54);const ts=f.timestamp/1000;f.close();const d=x.getImageData(0,0,96,54).data;let m=0,g=0;for(let i=0;i<d.length;i+=4){g+=d[i]+d[i+1]+d[i+2];if(old)m+=Math.abs(d[i]-old[i])+Math.abs(d[i+1]-old[i+1])+Math.abs(d[i+2]-old[i+2])}L.push([ts,m/5184,g/15552]);old=d}})();return t.getSettings()})()`).catch(e => 'E ' + e.message);
    await js(`(()=>{window.DRW=[];window.EV=[];const T=()=>Math.round(performance.now());for(const P of[WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){const o=P.drawArrays,b=P.bindFramebuffer;P.bindFramebuffer=function(k,f){this.off=!!f;return b.call(this,k,f)};P.drawArrays=function(...a){if(this.canvas.className=='wall'&&!this.off)DRW.push(performance.now());return o.apply(this,a)}}const r=Wall.rest;Wall.rest=v=>{EV.push([T(),'rest '+v]);return r(v)};for(const e of['blur','focus','resize'])addEventListener(e,()=>EV.push([T(),e]));document.addEventListener('visibilitychange',()=>EV.push([T(),'hidden '+document.hidden]))})()`);
    const run = async (name, ms) => { const e0 = await js('DRW.length=0;EV.length=0;Math.round(performance.now())'); await rj('L.length=0'); await W(ms);
      const p = await js(`(()=>{const d=DRW.slice(1).map((x,i)=>x-DRW[i]),s=[...d].sort((a,b)=>a-b),q=k=>+(s[Math.floor((s.length-1)*k)]||0).toFixed(1);return{draws:DRW.length,p50:q(.5),p95:q(.95),max:q(1),ev:EV.map(([t,e])=>[t-${e0},e])}})()`);
      const l = await rj(`(()=>{const l=L.slice(1);if(l.length<5)return{n:l.length};const dt=l.map((v,i)=>v[0]-L[i][0]),st=a=>{const s=[...a].sort((x,y)=>x-y),q=k=>+s[Math.floor((s.length-1)*k)].toFixed(2);return[q(.05),q(.5),q(.95),q(1)]};let run=0,most=0;for(const v of l){if(v[1]<.02)run++;else run=0;most=Math.max(most,run)}return{n:l.length,gap:st(dt),change:st(l.map(v=>v[1])),light:st(l.map(v=>v[2])),still:l.filter(v=>v[1]<.02).length,longestStill:most,back:l.filter((v,i)=>i>1&&Math.sign(v[2]-l[i-1][2])*Math.sign(l[i-1][2]-l[i-2][2])<0&&Math.abs(v[2]-l[i-1][2])>.6).length}})()`);
      R.runs.push([name, p, l]); save() };
    await js(`S.wall='${process.env.DM_WALL || 'drops'}';S.glass=70;S.sp=true;S.ytvol=5;S.wid=false;S.yt=[{id:'a1',k:'v',y:'${process.env.DM_VIDEO || 'M7lc1UVf-VE'}',n:'',a:''}];paint();save();refresh()`); await W(1500);
    await run('home', 5000);
    await js("set('mus','yt')"); await run('youtube tab', 5000);
    await js("A.ytplay({dataset:{v:'a1'}})"); await W(4000); await run('youtube plays', 6000);
    await js("document.querySelector('#ytv iframe').focus()"); await run('focus in the player', 9000);
    const o = new BrowserWindow({ width: 360, height: 240, x: 20, y: 60, backgroundColor: '#333', title: 'test' }); o.focus(); await run('another window in front', 10000);
    o.destroy(); w.focus(); await run('back', 5000);
    R.video = await js('Yt.now&&Yt.now.st+" "+Yt.now.t');
  } catch (e) { R.crash = e.message }
  save(); app.exit(0);
});
