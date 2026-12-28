'use strict';
/* Measures how evenly the moving background is drawn on this computer: electron program/test/wall.js . Own data folder, full
   screen for about a minute (DM_ONLY=dunes,sand: only these), writes wall.json into DM_OUT and closes by itself. */
const fs = require('fs'), path = require('path'), os = require('os');
const OUT = process.env.DM_OUT || path.join(os.tmpdir(), 'dm-wall-test'), DATA = process.env.DM_DATA = path.join(OUT, 'data');
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true }); process.env.DM_FEED = 'http://127.0.0.1:9/';
const { app, BrowserWindow, screen } = require('electron'), R = { runs: [] }, W = ms => new Promise(r => setTimeout(r, ms)), save = () => fs.writeFileSync(path.join(OUT, 'wall.json'), JSON.stringify(R));
require('../app/main.js');
app.whenReady().then(async () => {
  setTimeout(() => { R.late = true; save(); app.exit(1) }, 110000);
  try {
    await W(4000); const w = BrowserWindow.getAllWindows()[0]; w.focus(); const js = s => w.webContents.executeJavaScript(s, true);
    const d = screen.getPrimaryDisplay(); R.screen = [d.size, d.scaleFactor, d.displayFrequency]; R.gpu = await js(`(()=>{const g=document.createElement('canvas').getContext('webgl',{powerPreference:'low-power'}),e=g.getExtension('WEBGL_debug_renderer_info');return e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()`);
    await js(`(()=>{window.DRW=[];for(const P of[WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){const o=P.drawArrays,b=P.bindFramebuffer;P.bindFramebuffer=function(k,f){this.off=!!f;return b.call(this,k,f)};P.drawArrays=function(...a){if(this.canvas.className=='wall'&&!this.off)DRW.push(performance.now());return o.apply(this,a)}}window.MS=ms=>new Promise(done=>{DRW.length=0;const g=[],t0=performance.now();let p=0;const f=t=>{if(p)g.push(t-p);p=t;if(performance.now()-t0<ms)requestAnimationFrame(f);else{const S=l=>{l=[...l].sort((a,b)=>a-b);const q=k=>+(l[Math.floor((l.length-1)*k)]||0).toFixed(1);return{n:l.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}};const d=DRW.slice(1).map((x,i)=>x-DRW[i]),c=document.querySelector('canvas.wall');done({frames:S(g),draws:S(d),over50:d.filter(x=>x>50).length,size:c&&c.width+'x'+c.height,wall:localStorage.getItem('dm-wall'),tier:Glass.tier})}};requestAnimationFrame(f)})})()`);
    for (const [wall, glass, ilook, sp] of [['drops', 50, 'color', true], ['drops', 80, 'color', true], ['drops', 80, 'clear', true], ['sand', 50, 'color', true], ['sand', 80, 'color', true], ['petal', 80, 'color', true], ['silk', 80, 'color', false], ['ribbon', 50, 'color', true], ['dunes', 50, 'color', true]].filter(r => !process.env.DM_ONLY || process.env.DM_ONLY.split(',').includes(r[0]))) {
      await js(`S.wall='${wall}';S.glass=${glass};S.ilook='${ilook}';S.sp=${sp};localStorage.removeItem('dm-wall');Glass.retry();0`); await W(1500);
      R.runs.push([wall, glass, ilook, await js('MS(6500)')]); save();
    }
  } catch (e) { R.crash = e.message }
  save(); app.exit(0);
});
