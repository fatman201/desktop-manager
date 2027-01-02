'use strict';
/* Desktop Manager as a program of its own. It shows the page in app/page and gives it the same small set of
   Windows functions the Claude app gave it: start programs, look whether a file exists, size of the window.
   Only that page gets them; anything else opens in the normal browser. */
const Update = require('./update');
const { app, BrowserWindow, ipcMain, protocol, screen, shell, session, Menu, Tray, nativeImage, net } = require('electron');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const HOME = 'app://desktop/', ROOT = path.join(__dirname, 'page'), WIN = process.platform == 'win32';
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2', png: 'image/png' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-src https://www.youtube-nocookie.com";
/* YouTube's own small player, for the music panel. It is a frame without any of the functions below, and the only site that may be one.
   YouTube wants to know which program shows its player: a Referer with the id of this program */
const YT = 'https://www.youtube-nocookie.com/embed/', REF = 'https://hu.desktopmanager.app/';
/* the windows on the other screens, by the id of the screen; they show the same page with ?side=1, 2, ... */
const sides = new Map(); let wanted = false;
const ytFrame = () => win && !win.isDestroyed() ? win.webContents.mainFrame.frames.find(f => f.url.startsWith(YT)) : null;
/* a web page or an app link; never one that Windows would run as a script or open as a file */
const SAFE = u => /^[a-z][a-z0-9+.-]{1,30}:/i.test(u) && !/^(javascript|data|vbscript|file|blob|about|view-source|filesystem|ms-msdt|search-ms|search|app|shell|ms-officecmd):/i.test(u);

if (process.env.DM_DATA) app.setPath('userData', process.env.DM_DATA);
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('disable-component-update');
app.setAppUserModelId('hu.desktopmanager.app');
let win = null, moving = false, tray = null, icon = null;

/* ---- the window: its look is kept between starts, because Windows cannot change the frame of an open window ---- */
const FIRST = { frame: false, dragHeight: 0, resizable: false, hasShadow: false, roundedCorners: false, backgroundColor: '#05070f' };
const file = () => path.join(app.getPath('userData'), 'window.json');
let look = null;
const read = () => { try { const o = JSON.parse(fs.readFileSync(file(), 'utf8')); return o && typeof o == 'object' ? o : FIRST } catch (e) { return FIRST } };
const KEYS = { frame: 'boolean', dragHeight: 'number', resizable: 'boolean', hasShadow: 'boolean', roundedCorners: 'boolean', alwaysOnTop: 'boolean', backgroundColor: 'string', width: 'number', height: 'number' };
const clean = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => typeof v == KEYS[k]));

/* what every window of this program has: links leave it, and it stays on its page */
const PREFS = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false, spellcheck: false, backgroundThrottling: true };
function fence(w) {
  w.webContents.setWindowOpenHandler(({ url }) => { if (SAFE(url)) shell.openExternal(url).catch(() => {}); return { action: 'deny' } });
  w.webContents.on('will-navigate', (e, url) => { if (url.startsWith(HOME)) return; e.preventDefault(); if (SAFE(url)) shell.openExternal(url).catch(() => {}) });
}
function open(at) {
  look ||= clean(read());
  const { dragHeight, ...o } = look, full = o.frame === false, d = at ? screen.getDisplayMatching(at) : screen.getPrimaryDisplay();
  const size = full ? d.bounds : { width: Math.min(o.width || 1280, d.workArea.width), height: Math.min(o.height || 820, d.workArea.height) };
  const w = new BrowserWindow({ ...o, ...size, ...(full ? { thickFrame: false } : {}), center: !full, show: false, title: 'Desktop Manager', icon: path.join(__dirname, 'icon.png'), backgroundColor: o.backgroundColor || '#05070f',
    webPreferences: PREFS });
  w.once('ready-to-show', () => { if (full) w.setBounds(d.bounds); w.show() });
  fence(w); /* the frame of the player stays with the player; what YouTube puts inside it, such as its ads, is left alone */
  w.webContents.on('will-frame-navigate', e => { if (!e.isMainFrame && !e.url.startsWith(YT) && (!e.frame?.parent || e.frame.parent.frameTreeNodeId == w.webContents.mainFrame.frameTreeNodeId)) e.preventDefault() });
  w.webContents.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) { setSides(false); stop() } });
  w.webContents.on('render-process-gone', () => { setSides(false); stop(); if (!w.isDestroyed()) w.reload() });
  w.on('closed', () => { if (win == w) { win = null; setSides(false) } });
  /* a page that came as an update has to show its desktop; if it does not, the one before is used again */
  w.webContents.on('did-finish-load', () => setTimeout(async () => {
    if (w.isDestroyed()) return; const ok = await w.webContents.executeJavaScript("document.querySelectorAll('#bar button').length > 2 && !!document.querySelector('#icons')").catch(() => false);
    if (Update.judge(ok)) w.webContents.reload();
  }, 5000));
  w.loadURL(HOME); return win = w;
}

/* ---- the other screens ----
   The page asks for them (sides). Each one gets a window of its own over its desktop, without a button on the taskbar of Windows.
   n: 0 is the screen of the main window, the others are counted from left to right. px: the same place in real pixels,
   because screens may have different scales. h: the window as Windows knows it. */
function spots() {
  const own = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const rest = screen.getAllDisplays().filter(d => d.id != own.id).sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y);
  return [own, ...rest].map((d, n) => { const s = sides.get(d.id), b = d.bounds, k = d.scaleFactor;
    return { n, id: String(d.id), bounds: b, px: WIN ? screen.dipToScreenRect(null, b) : { x: b.x * k, y: b.y * k, width: b.width * k, height: b.height * k }, scale: k, on: !!s, h: s && !s.w.isDestroyed() ? handle(s.w) : '' } });
}
const handle = w => { const b = w.getNativeWindowHandle(); return String(b.length == 8 ? b.readBigInt64LE() : b.readInt32LE()) };
function side(d, n) {
  const w = new BrowserWindow({ ...d.bounds, show: false, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, hasShadow: false, thickFrame: false, roundedCorners: false, skipTaskbar: true,
    ...(WIN ? { type: 'toolbar' } : {}), title: 'Desktop Manager ' + (n + 1), icon: path.join(__dirname, 'icon.png'), backgroundColor: look?.backgroundColor || '#05070f', webPreferences: PREFS }), o = { w, n };
  w.once('ready-to-show', () => { w.setBounds(d.bounds); w.showInactive(); w.setBounds(d.bounds) });
  fence(w); w.webContents.on('will-frame-navigate', e => { if (!e.isMainFrame) e.preventDefault() });
  const id = w.webContents.id;
  w.webContents.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) stop(id) });
  w.webContents.on('render-process-gone', () => { stop(id); if (!w.isDestroyed()) setTimeout(() => w.isDestroyed() || w.reload(), 2000) });
  /* closed by hand, with Alt+F4: it stays away until the page asks again */
  w.on('closed', () => { stop(id); if (sides.get(d.id) == o) { sides.delete(d.id); tellSides() } });
  sides.set(d.id, o); w.loadURL(HOME + '?side=' + n);
}
const drop = (id, o) => { sides.delete(id); if (!o.w.isDestroyed()) o.w.destroy() };
function tellSides() { const l = spots(); for (const w of [win, ...[...sides.values()].map(s => s.w)]) if (w && !w.isDestroyed()) w.webContents.send('sides', l); return l }
function setSides(on) {
  wanted = !!on && !!win; const l = wanted ? spots().slice(1) : [], all = new Map(screen.getAllDisplays().map(d => [d.id, d]));
  for (const [id, o] of [...sides]) if (!l.some(s => s.id == String(id) && s.n == o.n)) drop(id, o);
  for (const s of l) { const d = [...all.values()].find(d => String(d.id) == s.id), o = sides.get(d.id);
    if (!o) side(d, s.n); else { const b = o.w.getBounds(); if (['x', 'y', 'width', 'height'].some(k => b[k] != d.bounds[k])) o.w.setBounds(d.bounds) } }
  return tellSides();
}
/* a screen was plugged in, taken away, turned or scaled; Windows reports that in several steps */
let again = 0; const moved = () => { clearTimeout(again); again = setTimeout(() => { if (win) wanted ? setSides(true) : tellSides() }, 700) };

/* ---- child processes ---- */
const kids = new Map();
/* a hidden start would also hide the program that explorer.exe opens */
const quiet = c => !/^explorer(\.exe)?$/i.test(path.win32.basename(c));
function end(p) { try { p.stdin?.end() } catch (e) {} if (p.exitCode === null && p.pid) { if (WIN) cp.execFile('taskkill', ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true }, () => {}); else p.kill() } }
/* of: only those of one window */
function stop(of) { for (const [id, p] of kids) if (of === undefined || p.dmOf == of) { if (p.dmHelper) end(p); kids.delete(id) } }

const F = {
  async exec(e, cmd, o = {}) {
    if (typeof cmd != 'string' || !cmd) throw Error('EINVAL: command');
    return new Promise(done => cp.exec(cmd, { timeout: Math.min(+o.timeout || 0, 120000), encoding: 'buffer', maxBuffer: 16e6, windowsHide: true, cwd: os.homedir() }, (x, out, err) =>
      done({ stdout: String(out), stderr: String(err), code: !x ? 0 : typeof x.code == 'number' ? x.code : null, signal: x?.signal || null, truncated: x?.code == 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' })));
  },
  async spawn(e, id, cmd, args = []) {
    const to = e.sender, say = (...a) => { if (!to.isDestroyed()) to.send('kid', id, ...a) }; let p;
    if (typeof cmd != 'string' || !Array.isArray(args) || /\.(cmd|bat)$/i.test(cmd)) throw Error('EINVAL: command');
    try { p = cp.spawn(cmd, args.map(String), { windowsHide: quiet(cmd), cwd: os.homedir() }) } catch (x) { return say('error', x.message) }
    p.dmHelper = /powershell/i.test(cmd); p.dmOf = to.id; kids.set(id, p); p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8'); p.stdin.on('error', () => {});
    p.stdout.on('data', s => say('out', s)); p.stderr.on('data', s => say('err', s));
    p.on('error', x => { kids.delete(id); say('error', x.message) }); p.on('exit', (c, s) => { kids.delete(id); say('exit', c, s) });
  },
  async write(e, id, s) { const p = kids.get(id); if (!p) throw Error('ESRCH: it has ended'); p.stdin.write(String(s)) },
  async close(e, id) { kids.get(id)?.stdin.end() },
  async kill(e, id) { const p = kids.get(id); if (p) end(p) },
  async exists(e, p) { return typeof p == 'string' && fs.promises.access(p.replace(/^~(?=[\\/])/, os.homedir())).then(() => true, () => false) },
  async openPath(e, p) {
    if (/\.(exe|com|bat|cmd|msi|ps1|vbs|js|jse|wsf|wsh|hta|scr|pif|reg|lnk|url|cpl|msc)$/i.test(p)) throw Error('EPERM: a program');
    const m = await shell.openPath(p); if (m) throw Error('EIO: ' + m);
  },
  async platform() { return process.env.DM_OS || process.platform },
  async homedir() { return os.homedir() },
  async displays() { return screen.getAllDisplays().map(({ id, label, bounds, workArea, size, workAreaSize, scaleFactor, rotation, internal }) => ({ id, label, bounds, workArea, size, workAreaSize, scaleFactor, rotation, internal })) },
  async sides(e, on) { if (e.sender != win.webContents) return spots(); return setSides(on) },
  async getBounds(e) { return BrowserWindow.fromWebContents(e.sender).getBounds() },
  /* the size and the look belong to the main window; the others follow their screen */
  async setBounds(e, b) { if (e.sender == win.webContents) win.setBounds(Object.fromEntries(['x', 'y', 'width', 'height'].filter(k => Number.isFinite(b?.[k])).map(k => [k, Math.round(b[k])]))) },
  async hide(e) { if (e.sender == win.webContents) win.minimize() },
  async getOptions() { return { options: look, applied: look } },
  async setOptions(e, o) {
    if (e.sender != win.webContents) return { applied: 'now', reloading: false, options: look };
    o = clean(o); if (JSON.stringify(Object.entries(o).sort()) == JSON.stringify(Object.entries(look).sort())) return { applied: 'now', reloading: false, options: look };
    look = o; try { fs.writeFileSync(file(), JSON.stringify(o)) } catch (x) {}
    /* the answer has to arrive before the page goes away */
    setTimeout(() => { moving = true; const old = win, at = old?.getBounds(); setSides(false); stop(); open(at); if (old && !old.isDestroyed()) old.destroy(); moving = false }, 150);
    return { applied: 'now', reloading: true, options: o };
  },
  /* the player of YouTube. 'info': the name of a video or playlist from a link, 'do' and 'look': only for when the messages between the page and the player do not get through */
  async yt(e, k, a, b) {
    if (k == 'info') {
      if (!/^[\w-]{11,70}$/.test(b)) throw Error('EINVAL: id');
      const u = a == 'l' ? 'https://www.youtube.com/playlist?list=' + b : 'https://www.youtube.com/watch?v=' + b;
      const r = await net.fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(u), { credentials: 'omit', signal: AbortSignal.timeout(10000) });
      if (!r.ok) return { code: r.status }; const o = await r.json(); return { n: String(o.title || ''), a: String(o.author_name || '') };
    }
    const f = ytFrame(); if (!f) return null;
    if (k == 'look') return f.executeJavaScript(`(()=>{const p=document.getElementById('movie_player');if(!p||!p.getPlayerState)return null;const g=(n,d)=>{try{return p[n]()}catch(e){return d}},v=g('getVideoData',{})||{};return{playerState:g('getPlayerState'),currentTime:g('getCurrentTime'),duration:g('getDuration'),volume:g('getVolume'),muted:!!g('isMuted'),videoData:{video_id:String(v.video_id||''),title:String(v.title||''),author:String(v.author||'')},playlist:g('getPlaylist',null)||[],playlistIndex:g('getPlaylistIndex',-1),errorCode:+v.errorCode||0}})()`);
    if (k == 'do' && ['playVideo', 'pauseVideo', 'seekTo', 'setVolume', 'mute', 'unMute', 'nextVideo', 'previousVideo'].includes(a)) return f.executeJavaScript(`void document.getElementById('movie_player')?.${a}?.(...${JSON.stringify((Array.isArray(b) ? b : []).filter(x => typeof x == 'number' || typeof x == 'boolean'))})`);
    throw Error('EINVAL: command');
  },
  /* a balloon next to the clock; Windows shows it as a normal message, and nothing has to be registered for it */
  async note(e, body) {
    if (!WIN) return; if (!tray) { tray = new Tray(path.join(__dirname, 'icon.png')); tray.setToolTip('Desktop Manager'); const back = () => { if (win?.isMinimized()) win.restore(); win?.show() }; tray.on('click', back); tray.on('balloon-click', back) }
    tray.displayBalloon({ title: 'Desktop Manager', content: String(body).slice(0, 250), icon, iconType: 'custom', noSound: false });
    clearTimeout(tray.dm); tray.dm = setTimeout(() => { tray?.destroy(); tray = null }, 30000);
  }
};
for (const [k, f] of Object.entries(F)) ipcMain.handle(k, (e, ...a) => { if (!win || e.sender != win.webContents && ![...sides.values()].some(s => !s.w.isDestroyed() && s.w.webContents == e.sender) || !e.senderFrame?.url.startsWith(HOME)) throw Error('EPERM: not this page'); return f(e, ...a) });

if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } });
  app.on('window-all-closed', () => { if (!moving) app.quit() }); app.on('will-quit', () => stop());
  app.on('web-contents-created', (e, c) => c.on('will-attach-webview', x => x.preventDefault()));
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png'));
    protocol.handle('app', async q => {
      const u = new URL(q.url), base = Update.dir(), p = path.normalize(path.join(base, decodeURIComponent(u.pathname == '/' ? '/index.html' : u.pathname)));
      if (u.host != 'desktop' || !p.startsWith(base + path.sep)) return new Response('', { status: 404 });
      try { return new Response(await fs.promises.readFile(p), { headers: { 'content-type': TYPE[path.extname(p).slice(1)] || 'application/octet-stream', 'content-security-policy': CSP, 'cache-control': 'no-store' } }) } catch (x) { return new Response('', { status: 404 }) }
    });
    const ok = p => /^(clipboard-sanitized-write|fullscreen)$/.test(p);
    session.defaultSession.setPermissionRequestHandler((c, p, cb) => cb(ok(p))); session.defaultSession.setPermissionCheckHandler((c, p) => ok(p));
    session.defaultSession.webRequest.onBeforeSendHeaders({ urls: [YT + '*'] }, (q, cb) => cb({ requestHeaders: { ...q.requestHeaders, Referer: REF } }));
    Update.init(app.getPath('userData'), ROOT, net.fetch); open();
    for (const k of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(k, moved);
    setTimeout(Update.check, 15000); setInterval(Update.check, 3 * 3600e3);
  });
}
