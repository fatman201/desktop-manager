'use strict';
/* Updates by itself: looks for a newer page at the address in feed.json, downloads only the files that changed, checks
   every one of them against its fingerprint, and uses the new page from the next start on. A page that does not come up
   is dropped and never tried again. Without an address nothing is looked for. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const FEED = process.env.DM_FEED || (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'feed.json'), 'utf8')).url || '' } catch (e) { return '' } })();
const SHELL = 1, OK = /^(index\.html|(js|css|fonts)\/[\w.-]+\.(js|css|woff2))$/, MAX = 8e6;
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) != (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false };
const version = d => { try { return /VERSION='([\d.]+)'/.exec(fs.readFileSync(path.join(d, 'js/settings.js'), 'utf8'))?.[1] || '0' } catch (e) { return '0' } };
let home, own, get, now, busy = false, log = '';
const state = () => { try { return JSON.parse(fs.readFileSync(path.join(home, 'state.json'), 'utf8')) || {} } catch (e) { return {} } };
const keep = s => { fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(path.join(home, 'state.tmp'), JSON.stringify(s)); fs.renameSync(path.join(home, 'state.tmp'), path.join(home, 'state.json')) };
const whole = v => { try { const d = path.join(home, v), m = JSON.parse(fs.readFileSync(path.join(d, 'files.json'), 'utf8')); return Object.entries(m).every(([f, h]) => OK.test(f) && hash(fs.readFileSync(path.join(d, f))) == h) && version(d) == v } catch (e) { return false } };

function init(data, bundled, fetch) {
  home = path.join(data, 'pages'); own = now = bundled; get = fetch; const s = state();
  if (/^[\d.]+$/.test(s.use || '') && newer(s.use, version(own)) && whole(s.use)) now = path.join(home, s.use);
  /* what is not used any more */
  try { for (const f of fs.readdirSync(home)) if (/^[\d.]+(\.part)?$/.test(f) && path.join(home, f) != now) fs.rmSync(path.join(home, f), { recursive: true, force: true }) } catch (e) {}
}
/* called some seconds after the page was loaded; true: load it again, from the page of the program itself */
function judge(ok) { if (ok || now == own) return false; const s = state(); keep({ bad: [...s.bad || [], s.use].slice(-20) }); now = own; log = 'dropped'; return true }

async function load(u, max) {
  const r = await get(u, { cache: 'no-store', redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(60000) }); if (!r.ok) throw Error(r.status);
  const b = Buffer.from(await r.arrayBuffer()); if (b.length > max) throw Error('too large'); return b;
}
async function check() {
  if (busy || !/^(https:\/\/|http:\/\/127\.0\.0\.1:)/.test(FEED)) return log = FEED ? log : 'no address'; busy = true;
  try {
    const m = JSON.parse(await load(FEED + 'update.json', 1e5)), v = String(m.version), s = state(), have = s.use && newer(s.use, version(now)) ? s.use : version(now);
    if (!/^\d+(\.\d+){1,2}$/.test(v) || !newer(v, have) || (s.bad || []).includes(v)) return log = 'up to date'; if (m.shell > SHELL) return log = 'needs a new program';
    const files = Object.entries(m.files), part = path.join(home, v + '.part'); if (!m.files['index.html'] || files.length > 80 || !files.every(([f, h]) => OK.test(f) && /^[0-9a-f]{64}$/.test(h))) throw Error('bad list');
    fs.rmSync(part, { recursive: true, force: true });
    for (const [f, h] of files) {
      let b = null; try { b = fs.readFileSync(path.join(now, f)); if (hash(b) != h) b = null } catch (e) {}
      b ||= await load(FEED + 'page/' + f, MAX); if (hash(b) != h) throw Error('damaged: ' + f);
      fs.mkdirSync(path.dirname(path.join(part, f)), { recursive: true }); fs.writeFileSync(path.join(part, f), b);
    }
    fs.writeFileSync(path.join(part, 'files.json'), JSON.stringify(m.files)); const to = path.join(home, v); fs.rmSync(to, { recursive: true, force: true }); fs.renameSync(part, to);
    if (!whole(v)) throw Error('damaged'); keep({ ...s, use: v }); return log = 'ready: ' + v;
  } catch (e) { return log = 'failed: ' + e.message } finally { busy = false }
}
module.exports = { init, check, judge, dir: () => now, version, get log() { return log } };
if (process.env.DM_FEED) globalThis.__upd = module.exports;   /* for the tests */
