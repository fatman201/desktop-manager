'use strict';
/* =====================================================================
   WINDOWS APP: starts installed programs when this page runs as an app
   installed from the Claude desktop app. In a browser it does nothing.

   It also fills the screen and opens the installed Claude app.
   It plugs into Launcher (js/launcher.js) as its host. Programs are handed
   to Windows' own explorer.exe, so they keep running after this window
   closes, and no command line is built from a saved path.
   ===================================================================== */
const WinApp = (() => {
  let d = null, perm = '', inst = 'unavailable', os = '', apps = null, env = null;
  const FILE = /^(%[\w()]+%|[a-z]:)\\[^"<>|?*\r\n]+\.(exe|lnk)$/i, STORE = /^shell:AppsFolder\\[^"<>|?*%:\/\x00-\x1f]+$/i;
  /* the ready-made programs: s = their names in the Windows Start menu, e = their process, w = other processes
     that own their windows, f = where they usually are */
  const PF = '%ProgramFiles%\\', P8 = '%ProgramFiles(x86)%\\', LA = '%LOCALAPPDATA%\\', RA = '%APPDATA%\\', GC = 'Google\\Chrome\\Application\\chrome.exe';
  const KNOWN = {
    discord: { s: ['discord'], e: 'Discord', f: [RA + 'Microsoft\\Windows\\Start Menu\\Programs\\Discord Inc\\Discord.lnk'] },
    steam: { s: ['steam'], e: 'steam', w: ['steamwebhelper'], f: [P8 + 'Steam\\steam.exe'] },
    chrome: { s: ['google chrome', 'chrome'], e: 'chrome', f: [PF + GC, P8 + GC, LA + GC] },
    spotify: { s: ['spotify'], e: 'Spotify', f: [RA + 'Spotify\\Spotify.exe'] },
    'vs code': { s: ['visual studio code', 'vs code'], e: 'Code', f: [LA + 'Programs\\Microsoft VS Code\\Code.exe', PF + 'Microsoft VS Code\\Code.exe'] }
  };
  const known = a => KNOWN[fold(a.n)] || a.l && KNOWN[fold(PRE.find(p => p.l == a.l)?.n || '')] || {};
  const err = (code, m = code) => Object.assign(new Error(m), { code });
  const cleanFile = s => { s = String(s || '').trim().replace(/^"(.*)"$/, '$1'); return FILE.test(s) || STORE.test(s) ? s : '' };

  /* ---- a program that did not come from this computer's owner (an imported backup) asks once ---- */
  const key = a => (a.x || '') + '|' + (a.l || ''), okList = () => parse(get('dm-ok')) || [];
  const trusted = a => PRE.some(p => key(p) == key(a) || p.l && p.l == a.l && !a.x) || okList().includes(key(a));
  const trust = a => { if (!trusted(a)) put('dm-ok', JSON.stringify([...okList(), key(a)].slice(-300))) };

  /* ---- talking to Windows ---- */
  const run_ = cmd => d.childProcess.exec(cmd, { timeout: 20000 });
  async function vars() {
    if (env) return env; const v = {};
    for (const l of (await run_('set')).stdout.split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0) v[l.slice(0, i).toLowerCase()] = l.slice(i + 1) }
    /* the command line garbles accented letters in the user name, so those folders are built from the home folder */
    const bad = k => !v[k] || /[^\x20-\x7e]/.test(v[k]);
    if (['userprofile', 'localappdata', 'appdata'].some(bad)) {
      let h = ''; try { h = await d.os.homedir() } catch (e) {}
      if (h) for (const [k, s] of [['userprofile', ''], ['localappdata', '\\AppData\\Local'], ['appdata', '\\AppData\\Roaming']]) if (bad(k)) v[k] = h + s;
    }
    return env = v;
  }
  async function expand(p) {
    if (!/%/.test(p)) return p; const v = await vars();
    return p.replace(/%([\w()]+)%/g, (m, n) => v[n.toLowerCase()] ?? m);
  }
  const hand = arg => new Promise((ok, no) => {            /* explorer.exe always ends with code 1, so its code says nothing */
    const c = d.childProcess.spawn('explorer.exe', arg ? [arg] : []);
    c.on('error', no); c.on('exit', () => ok()); setTimeout(ok, 4000);
  });
  const registered = async l => {                          /* does Windows know this kind of link? */
    const s = /^([a-z][a-z0-9+.-]*):/i.exec(l)?.[1];
    return !!s && (await run_(`reg query "HKCR\\${s}" /v "URL Protocol"`)).code === 0;
  };
  const nap = ms => new Promise(r => setTimeout(r, ms));
  const alive = async n => {                               /* does this process run? null when it can't be told */
    if (!/^[\w .()+-]+$/.test(n)) return null;
    const r = await run_(`tasklist /FI "IMAGENAME eq ${n}.exe" /NH /FO CSV`).catch(() => null);
    return r && r.stdout.toLowerCase().includes(`"${n.toLowerCase()}.exe"`);
  };
  /* everything in the Windows Start menu, Store apps too: [{n, x}] */
  async function installed(again) {
    if (apps && !again) return apps;
    const r = await run_('powershell.exe -NoProfile -NonInteractive -Command "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-StartApps | ConvertTo-Json -Compress"');
    let l = parse(r.stdout.replace(/^\uFEFF/, '').trim()); if (!l) throw err('list', r.stderr || 'no list'); if (!Array.isArray(l)) l = [l];
    /* most are opened by their Start menu name; some name their .exe file, games often have a link */
    return apps = l.map(a => { const n = String(a.Name || '').slice(0, 80), id = String(a.AppID || ''), l = /^(steam|com\.epicgames\.launcher|uplay|origin|origin2|battlenet|roblox|goggalaxy):/i.test(id) ? Launcher.cleanLink(id) : '';
      return { n, x: l ? '' : FILE.test(id) ? id : 'shell:AppsFolder\\' + id, ...(l ? { l } : {}) } }).filter(a => a.n && (a.l || FILE.test(a.x) || STORE.test(a.x)) && !/uninstall|eltávolítás/i.test(a.n)).sort((a, b) => a.n.localeCompare(b.n));
  }

  /* ---- starting a program ----
     Several ways, one after the other: its own file, the usual places, the Start menu, its app link.
     After each one Windows is asked whether the program really runs. The next way is used only when it does not. */
  const base = p => /([^\\]+)\.exe$/i.exec(p || '')?.[1] || '';
  const there = async p => !/%/.test(p) && await d.fs.exists(p);
  async function* ways(a, tried) {
    const x = cleanFile(a.x), k = known(a), mk = (w, p, e) => ({ w, p, exe: k.e || e, win: k.e ? [k.e, ...k.w || []] : e ? [e] : [], sure: !!k.e }), no = (w, m) => tried.push(w + ': ' + m);
    /* a program the person chose may be another one than its name says, so only its own file name counts */
    const own = p => { const e = base(p); return e && k.e && e.toLowerCase() == k.e.toLowerCase() ? mk('chosen', p, e) : { w: 'chosen', p, exe: e, win: e ? [e] : [], sure: false } };
    if (x) {
      if (STORE.test(x)) yield own(x); else {
        const p = await expand(x); if (await there(p)) yield own(p); else no('file', 'not found, ' + x);
      }
    }
    for (const f of k.f || []) { const p = await expand(f); if (await there(p)) yield mk('usual place', p, base(p)) }
    const old = !!apps, l = await installed().catch(e => { if (/^EPERM/.test(e.message)) throw e; no('Start menu', e.message.slice(0, 200)); return [] });
    const pick = l => (k.s || [fold(a.n)]).map(n => l.find(q => fold(q.n) == n)).find(Boolean);
    let s = pick(l); if (!s && old) s = pick(await installed(true).catch(() => []));   /* installed since the list was read? */
    if (s?.x) yield mk('Start menu', s.x, base(s.x)); else if (s?.l && !a.l) a = { ...a, l: s.l }; else if (l.length) no('Start menu', 'not in it');
    if (!a.l) return;
    if (!await registered(a.l)) return no('link', 'Windows does not know ' + a.l);
    const r = await run_(`reg query "HKCR\\${a.l.split(':')[0]}\\shell\\open\\command" /ve`).catch(() => null);
    const p = /REG_(?:EXPAND_)?SZ\s+"?([a-z]:\\[^"\r\n]+?\.exe)/i.exec(r?.stdout || '')?.[1] || '';
    if (p && /^[\x20-\x7e]+$/.test(p) && !await d.fs.exists(p)) return no('link', 'points to a missing file');
    yield mk('link', a.l, base(p));
  }
  /* the open windows at this moment, to tell new ones apart */
  const look = () => Object.assign(new Map(Running.raw().map(w => [w.id, w.title])), { on: Running.state == 'on' });
  const its = (c, w) => c.win.some(n => n.toLowerCase() == w.exe.toLowerCase());
  const fresh = (c, was) => Running.raw().find(w => !was.has(w.id) && (!c.win.length || its(c, w)));

  async function proof(c, was) {                           /* 'seen' | 'passed' (can't be told) | 'no' */
    for (let i = 0; i < 12; i++) {
      if (fresh(c, was)) return 'seen';
      if (c.exe) { const r = await alive(c.exe); if (r) return 'seen'; if (r === null) return 'passed' }
      else if (Running.state != 'on' && i) return 'passed';
      else if (Running.raw().some(w => w.fg)) return 'seen';   /* a window that was open already came forward */
      await nap(650);
      if (i == 11 && c.exe && await alive('consent')) i = 8;   /* Windows is still asking for permission to run it */
    }
    if (!c.exe) return 'passed';
    /* a small starter program may have ended already after starting the real one */
    if (!c.sure && (Running.state != 'on' || !document.hasFocus() || Running.raw().some(w => !was.has(w.id)))) return 'passed';
    return 'no';
  }
  async function go(p) {
    if (/,/.test(p) && (FILE.test(p) || STORE.test(p))) {                     /* explorer splits its argument at commas */
      if (/%/.test(p)) throw err('missing', 'this path can’t be passed on');
      await Promise.race([d.childProcess.exec(`start "" "${p}"`), nap(4000)]);
    } else await hand(p);
  }
  /* the second try for an .exe: started in its own folder, and Windows says why when it refuses */
  const quote = s => s.replace(/['‘’‚‛]/g, '$&$&');
  async function direct(p) {
    if (/%/.test(p)) return '';
    const r = await run_(`powershell.exe -NoProfile -NonInteractive -Command "try{Start-Process -FilePath '${quote(p)}' -WorkingDirectory '${quote(p.replace(/\\[^\\]+$/, '\\'))}' -ErrorAction Stop}catch{[Console]::OutputEncoding=New-Object Text.UTF8Encoding $false;[Console]::Out.Write($_.Exception.Message);exit 3}"`);
    return r.code === 3 ? r.stdout.replace(/\s+/g, ' ').trim().slice(0, 300) || 'refused' : '';
  }
  const going = new Set(); let round = 0;
  async function launch(a) {
    const id = key(a) + a.n, tried = [], done = new Set(), used = lastUse; let ran = 0, said = '';
    if (going.has(id)) return 'busy'; going.add(id); round++;
    trace = [VERSION];
    try {
      /* allowing lasts only until the next update of this page, so ask first and say what is being waited for */
      if (perm != 'granted') await check();
      if (perm == 'prompt') { mark('asks'); say(t('Starting programs needs your permission. Claude asks for it in its own window.')); await d.permissions.request(['full-access']).catch(() => {}); await check(); if (perm != 'granted') throw err('EPERM') }
      for await (const c of ways(a, tried)) {
        if (done.has(c.p.toLowerCase())) continue; done.add(c.p.toLowerCase());
        const was = look(); let r;
        try {
          await go(c.p); ran++; r = await proof(c, was);
          if (r == 'no' && /\.exe$/i.test(c.p) && FILE.test(c.p)) { const m = await direct(c.p); if (m) { said = m; tried.push(c.w + ': ' + m); continue } r = await proof(c, was) }
        } catch (e) { if (/^EPERM/.test(e.message)) throw e; tried.push(c.w + ': ' + e.message.slice(0, 200)); continue }
        mark(`${c.w} ${r}`); if (r != 'no') { bring(c.p == a.l ? c : { ...c, l: a.l }, was, used, a.n); return r }
        tried.push(c.w + ': started, but no program appeared');
      }
      throw err(ran ? 'dead' : 'missing');
    } catch (e) { if (/^EPERM/.test(e.message)) e.code = 'denied'; e.tried = tried; e.said = said; throw e } finally { going.delete(id); check() }
  }
  /* what to send along when a program does not start; the home folder's name is left out */
  const report = (a, e) => [VERSION, a.n, e.code || e.message, ...e.tried || [], 'windows ' + Running.state + ' ' + Running.way, 'screen ' + mode].join(' | ').replace(/[a-z]:\\users\\[^\\|]+/gi, '%USERPROFILE%');
  const can = a => !!d && !/denied|unavailable/.test(perm) && !!(cleanFile(a.x) || a.l || KNOWN[fold(a.n)]);
  async function check() { const p = await d.permissions.state('full-access').catch(() => 'unavailable'); if (p != perm) { perm = p; refresh() } Running.sync(d, perm) }

  /* opens a file the way a double click in Windows does */
  async function openFile(p) {
    const was = look(), used = lastUse;
    try {
      if (!await d.fs.exists(p)) throw err('missing');
      if (/\.(exe|com|bat|cmd|msi|ps1|vbs|js|jse|wsf|wsh|hta|scr|pif|reg|lnk|url|cpl|msc)$/i.test(p)) {
        /* explorer splits its argument at commas; the other way can't take a percent sign */
        if (/,/.test(p)) { if (/%/.test(p)) throw err('', 'path'); await Promise.race([d.childProcess.exec(`start "" "${p}"`), nap(4000)]) } else await hand(p);
      } else await d.shell.openPath(p);
      bring(ANY, was, used);
    } catch (e) { if (/^EPERM: (?!a program)/.test(e.message)) e.code = 'denied'; throw e } finally { check() }
  }
  /* starts Spotify without bringing it to the front: only its sound is needed */
  async function spotify() {
    try {
      const p = await expand(KNOWN.spotify.f[0]);
      if (await d.fs.exists(p)) { await Promise.race([d.childProcess.exec(`start "" /min "${p}" --minimized`), nap(4000)]); return }
      const a = (await installed()).find(a => fold(a.n) == 'spotify' && a.x); if (!a) throw err('missing');
      const was = look(); await hand(a.x);   /* the Store version can't start small, so its window is put away once it appears */
      for (let i = 0; i < 25; i++) { await nap(500); const x = Running.raw().find(x => !was.has(x.id) && /^spotify$/i.test(x.exe) && !x.min); if (x) { Running.small(x.id); return } }
    } catch (e) { if (/^EPERM/.test(e.message)) e.code = 'perm'; throw e } finally { check() }
  }

  function icon() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#4a63c8'); g.addColorStop(1, '#141c3a'); x.fillStyle = g; x.beginPath(); x.roundRect(8, 8, 240, 240, 54); x.fill();
    x.fillStyle = '#fff'; for (const [i, j, a] of [[0, 0, 1], [1, 0, .75], [0, 1, .75], [1, 1, .5]]) { x.globalAlpha = a; x.beginPath(); x.roundRect(66 + i * 66, 66 + j * 66, 58, 58, 13); x.fill() }
    return c.toDataURL('image/png');
  }
  /* ---- filling the whole screen ----
     The window loses its frame and takes the size of the display. Windows lets a window that covers the
     whole display lie over its taskbar. No Windows setting is changed.
     mode: off | ask | denied | unavailable | next (after a restart) | full | work (only up to the taskbar) | fail */
  let refused = '', mode = 'off', bare = false, busy = false, wish = '', first = true, tap = false;
  const setMode = m => { if (m != mode) { mode = m; if (typeof S != 'undefined') refresh() } };
  const log = () => parse(get('dm-full')) || {};
  async function reopen(o) {                               /* new options rebuild the window and load the page again */
    const l = log(), now = Date.now(), n = (l.t || []).filter(x => now - x < 60000);
    if (n.length > 3) return 'fail';                       /* never reload over and over */
    let booted = null; try { booted = sessionStorage.getItem('dm-booted') } catch (e) {}
    put('dm-full', JSON.stringify({ t: [...n, now], b: booted ? now : 0 })); save(); busy = true;
    const r = await d.window.setOptions(o).catch(() => { busy = false; return null });
    if (!r) return 'fail'; if (r.reloading) { setTimeout(() => busy = false, 6000); return 'wait' }
    busy = false; return r.applied == 'next_open' ? 'next' : 'ok';
  }
  async function cover() {
    if (document.hidden) return;
    try {
      const l = await d.screen.getAllDisplays(), at = await d.window.getBounds(), x = at.x + at.width / 2, y = at.y + at.height / 2;
      const g = (l.find(s => x >= s.bounds.x && x < s.bounds.x + s.bounds.width && y >= s.bounds.y && y < s.bounds.y + s.bounds.height) || l[0]).bounds;
      const same = b => ['x', 'y', 'width', 'height'].every(k => Math.abs(b[k] - g[k]) < 4);
      /* Windows may refuse the full size. Asking again at every return to the desktop would only make it flicker */
      const now = JSON.stringify([at, g]);
      if (!same(at) && now != refused) { await d.window.setBounds({ x: g.x, y: g.y, width: g.width, height: g.height }); const b = await d.window.getBounds(); refused = same(b) ? '' : JSON.stringify([b, g]) }
      const ok = same(await d.window.getBounds()); if (!ok && mode != 'work') tap = true; setMode(ok || document.fullscreenElement ? 'full' : 'work');
    } catch (e) { if (!/^(ECANCELED|ENOTSUP)/.test(e.message)) setMode('fail') }
  }
  let last = null;
  function screen(again) { if (d && perm) Running.sync(d, perm); if (!d || busy) return last; const w = S.full + '|' + S.top; return w == wish && !again ? last : last = fit(w, again) }
  async function fit(w, again) {
    const byHand = !first && !again; wish = w; first = false;
    if (SCR) { bare = true; return setMode('full') }   /* its window has the right size already */
    if (!d.window?.setOptions) return setMode('unavailable');
    const now = (await d.window.getOptions().catch(() => null))?.applied || {}; bare = now.frame === false;
    if (byHand) put('dm-full', null);
    if (!S.full) { tap = false; if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); if (bare) await reopen({ width: 1280, height: 820 }); return setMode('off') }
    let p = await d.permissions.state('overlay').catch(() => 'unavailable');
    if (p == 'prompt' && byHand) { await d.permissions.request(['overlay']).catch(() => {}); p = await d.permissions.state('overlay').catch(() => p) }
    if (p != 'granted') return setMode(p == 'prompt' ? 'ask' : p);
    const o = { frame: false, dragHeight: 0, resizable: false, hasShadow: false, roundedCorners: false, backgroundColor: '#05070f', ...(S.top ? { alwaysOnTop: true } : {}) };
    if (Object.keys(o).some(k => now[k] !== o[k]) || !S.top && now.alwaysOnTop) { const r = await reopen(o); if (r != 'ok') return setMode(r == 'wait' ? mode : r) }
    bare = true; await cover();
  }
  async function aside(hand) { if (SCR) return; await Running.yield(hand); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); await d.window.hide().catch(() => {}) }
  /* minimizes this window and makes sure of it: hide() may do nothing just after the window came up */
  async function away() { mark('minimize'); if (SCR) return; await aside(); await nap(500); if (!document.hidden && await Running.low()) mark('helper') }
  /* what happened to the last started program, for "Copy details"; no window titles */
  let trace = []; const mark = m => { if (trace.length < 40) trace.push(m) };
  /* The person went on before the program was up. It stays behind, but its button must not keep flashing,
     because that holds the Windows taskbar on screen. */
  async function hush(c, was) {
    mark('used again'); if (!was.on) return; const n = new Map();
    for (let i = 0; i < 25; i++) {
      for (const w of Running.raw()) if (!was.has(w.id) && (!c.win.length || its(c, w)) && !w.fg && (n.get(w.id) || 0) < 3) { n.set(w.id, (n.get(w.id) || 0) + 1); Running.quiet(w.id) }
      await nap(900);
    }
  }
  /* After a program was started, its window has to be seen. Most programs come to the front by themselves.
     One that opens behind this desktop is brought forward; when Windows refuses that, the desktop is minimized.
     Whether it is in front is read from the list of windows, not guessed from the focus of this page.
     c.win = the processes to look for; empty: any new window. was = the windows before. used = the last click before.
     c.l = its app link, for a program that runs already but shows no window. */
  async function bring(c, was, used, n) {
    if (!d || !bare) return;
    const my = ++round, over = () => lastUse > used || round != my;   /* the desktop was used again, or something else was started */
    const met = new Set(), known = was.on; let any = false, cur = null, tries = 0;
    mark(`${mode}${S.top ? ' top' : ''} ${Running.state}`);
    if (S.top && Running.state != 'on') return away();   /* above everything else, so it has to go */
    for (let i = 0; i < 40; i++) {
      await nap(600); if (over()) return hush(c, was); const here = document.hasFocus() && !document.hidden;
      if (Running.state == 'on') {
        const l = Running.raw(), own = c.win.length ? l.filter(w => its(c, w)) : [], ch = l.filter(w => was.has(w.id) && was.get(w.id) != w.title); any ||= own.length > 0;
        /* the list was not there yet at the start: which windows are new can't be told */
        const w = (known || c.win.length) && l.find(w => !was.has(w.id) && (!c.win.length || its(c, w)) && !met.has(w.id)) || !met.size && i > 2 && (own[0] || !c.win.length && (l.find(w => w.fg) || known && ch.length == 1 && ch[0]));
        if (w) { met.add(w.id); cur = { id: w.id, t: Date.now() }; tries = 0; mark(`window ${i}`) }
        if (cur && Date.now() - cur.t < 5000) {
          const x = l.find(x => x.id == cur.id); if (!x) { cur = null; continue }
          const front = x.fg && !x.min;
          if (S.top) { if (!document.hidden) { await away(); await Running.raise(cur.id) } return mark('done') }
          if (front) { if (tries) mark('in front'); tries = 0; cur.up = true; continue }
          if (cur.up && x.min) { mark('hidden'); cur = null; continue }   /* it was seen, and the person minimized it */
          if (!here && l.some(o => o.fg)) { if (!own.some(o => o.fg)) { mark('another in front'); Running.quiet(cur.id) } continue }   /* the person went on to another program */
          if (!tries) { await nap(400); if (over()) return hush(c, was); if (Running.raw().find(o => o.id == cur?.id)?.fg) continue }
          if (tries++ < 2) mark('raise ' + (await Running.raise(cur.id) ? 1 : 0));
          else if (await Running.seen(cur.id)) return mark('above');   /* without the keyboard focus, but it can be seen */
          else { await away(); await Running.raise(cur.id); return }
        }
      } else if (here && c.win.length && (i == 3 || i == 10 || i == 25)) { const p = await poke(c.win[0]); mark('poke ' + (p ? 1 : 0)); if (p) { await nap(700); if (!over() && document.hasFocus()) await away(); return } }
      /* it runs, but nothing is to be seen: its link asks it to show itself */
      if (i == 7 && c.l && !any && document.hasFocus() && await registered(c.l).catch(() => false)) { if (over()) return; mark('link'); await hand(c.l).catch(() => {}) }
    }
    mark(any ? 'seen' : 'no window');
    if (n && c.win.length && !any && document.hasFocus() && await alive(c.win[0]))
      toast(t('{n} is running, but it has no open window. It may be among the icons next to the Windows clock.', { n }), { title: n, kind: 'run', ms: 12000, acts: [{ n: t('Minimize this desktop'), f: aside }] });
  }
  /* without the list of windows: the main window of this process, if it has one */
  const poke = async n => /^[\w .()+-]+$/.test(n) && (await run_(`powershell.exe -NoProfile -NonInteractive -Command "$p=Get-Process -Name '${n}' -ErrorAction SilentlyContinue | Where-Object {$_.MainWindowHandle -ne 0} | Select-Object -First 1;if($p -and (New-Object -ComObject WScript.Shell).AppActivate($p.Id)){exit 0}else{exit 1}"`).catch(() => null))?.code === 0;
  const ANY = { win: [] };
  document.addEventListener('visibilitychange', () => { if (!SCR && !document.hidden && d && bare && S.full) cover() });
  document.addEventListener('fullscreenchange', () => { if (!SCR && d && bare) document.fullscreenElement ? setMode('full') : cover() });
  document.addEventListener('click', e => {
    if (tap && bare && !e.target.closest?.('[data-ic],[data-act],a,.tile')) {   /* not together with a program: the switch would cover it */
      tap = false; document.documentElement.requestFullscreen?.().catch(() => {}) }   /* the second way, which needs a click */
    if (d && e.target.closest?.('a[target=_blank]')) bring(ANY, look(), lastUse);
  });
  window.addEventListener('focus', () => { if (!SCR && d && bare && S.full && mode != 'off') cover() });

  /* the installed Claude app: its own link first, then its Start menu entry */
  async function claude() {
    const was = look(), used = lastUse, c = { win: ['claude'] };
    try {
      if (await registered('claude:')) await hand('claude://claude.ai/new');
      else { const f = l => l.find(a => fold(a.n) == 'claude' && a.x), had = apps, a = f(await installed()) || had && f(await installed(true));   /* the remembered list may be older than the app */
        if (!a) { await hand('https://claude.ai/new'); bring(ANY, was, used); return false } await hand(a.x) }
      bring(c, was, used); return true;
    } catch (e) { if (/^EPERM/.test(e.message)) e.code = 'denied'; throw e } finally { check() }
  }

  /* Windows' own File Explorer; p is one of PLACES or empty */
  async function explorer(p) {
    const was = look(), used = lastUse;
    try { await hand(PLACES.some(x => x[0] == p) ? p : ''); bring({ win: ['explorer'] }, was, used) }
    catch (e) { if (/^EPERM/.test(e.message)) e.code = 'denied'; throw e } finally { check() }
  }

  /* parts of Windows: Settings, Task Manager, Control Panel, Downloads */
  async function part(id) {
    const was = look(), used = lastUse, s = SYS[id];
    try { await hand(await expand(s.x)); bring(s.e ? { win: [s.e] } : ANY, was, used) }
    catch (e) { if (/^EPERM/.test(e.message)) e.code = 'denied'; throw e } finally { check() }
  }
  /* Without /f Windows closes nothing by force; with a waiting time above 0 it would. */
  const POWER = {
    off: '"%windir%\\System32\\shutdown.exe" /s /t 0', re: '"%windir%\\System32\\shutdown.exe" /r /t 0', out: '"%windir%\\System32\\shutdown.exe" /l',
    wlock: '"%windir%\\System32\\rundll32.exe" user32.dll,LockWorkStation',
    sleep: `powershell.exe -NoProfile -NonInteractive -Command "Add-Type -AssemblyName System.Windows.Forms;if([System.Windows.Forms.Application]::SetSuspendState('Suspend',$false,$false)){exit 0}else{exit 5}"`
  };
  async function power(k) {
    try { const r = await run_(POWER[k]); if (r.code) throw err('power', String(r.code)) }   /* no code: cut off by the sleep itself */
    catch (e) { if (/^EPERM/.test(e.message)) e.code = 'denied'; throw e } finally { check() }
  }
  /* a message of Windows itself, for reminders while another program is in front */
  const notes = () => d ? d.permissions.state('notifications').catch(() => 'unavailable') : Promise.resolve('unavailable');
  async function ping(body, always) { if (Game.quiet && !always) return; if (!d || document.hasFocus() && !document.hidden || await Bell.own(body)) return; if (await notes() == 'granted') await d.notification.show({ body: String(body).slice(0, 300) }).catch(() => {}) }

  const ready = (async () => {
    let q = null; try { q = await window.claude?.use?.('desktop') } catch (e) {} if (!q) return;
    if (!q.fs) { inst = await q.install.state().catch(() => 'unavailable'); api.install = q.install; refresh(); return }
    os = await q.os.platform().catch(() => ''); q.app.dock.setIcon(icon()).catch(() => {});
    if (os != 'win32') { refresh(); return }
    d = q; Screens.attach(q); await check(); Launcher.registerHost({ name: 'Windows app', can, launch }); await screen();
    if (SCR) return;
    if (mode == 'ask') toast(t('The app can fill the whole screen and start your programs. Claude asks for your permission in its own window.'), { title: t('Full screen'), kind: 'full', stay: true, acts: [{ n: t('Allow'), p: 1, f: () => api.askFull() }, { n: t('Not now') }] });
    else if (perm == 'prompt' && S.runbar) toast(t('To show your open programs on the taskbar, allow starting programs again. Claude asks after every update.'), { title: t('Open programs on the taskbar'), kind: 'full', stay: true, acts: [{ n: t('Allow'), p: 1, f: () => api.allow() }, { n: t('Not now') }] });
    let n = 0; const again = setInterval(() => { if (perm != 'unavailable' && mode != 'unavailable' || ++n > 12) clearInterval(again); else { check(); if (mode == 'unavailable') screen(1) } }, 5000);
  })();

  const api = {
    ready, trusted, trust, cleanFile, installed, report, install: null,
    openFile, spotify, get desk() { return d }, get on() { return !!d }, get perm() { return perm }, get inst() { return inst }, get os() { return os },
    async setup(open) { const r = await api.install[open ? 'open' : 'request']().catch(() => 'failed'); inst = await api.install.state().catch(() => inst); refresh(); return r },
    async allow() { await d.permissions.request(['full-access']).catch(() => {}); await check() },
    async manage() { await d.permissions.manage().catch(() => {}); await check() },
    async openPlace(p) { const was = look(), used = lastUse; p = await expand(p.trim().replace(/^"(.*)"$/, '$1')); if (!await d.fs.exists(p)) throw err('missing'); await d.shell.openPath(p); bring(ANY, was, used) },
    get busy() { return busy }, get trace() { return trace.join(', ') }, part, power, ping, names: a => known(a).s || [], exeOf: a => known(a).e || '', async askNotes() { if (await notes() == 'prompt') await d.permissions.request(['notifications']).catch(() => {}) },
    get mode() { return mode }, get bare() { return bare }, screen, claude, explorer, aside, away,
    async askFull() { await d.permissions.request(['full-access', 'overlay']).catch(() => {}); await check(); wish = ''; await screen(1) },
    /* the window was just rebuilt: startup programs are running already */
    get rebuilt() { return Date.now() - (log().b || 0) < 30000 }
  };
  return api;
})();

/* ---- the full screen row in Settings ---- */
function fullRow() {
  if (!WinApp.on) return `<p class="mute">${t('Works only in the Windows app.')}</p>`;
  const sw = (k, n) => `<label class="row swr"><span class="grow">${t(n)}</span><input type="checkbox" role="switch" data-set="${k}" ${S[k] ? 'checked' : ''}></label>`;
  const m = { ask: 'Claude has to ask for your permission first.', denied: 'You have not allowed this app to change its window.', unavailable: 'Claude does not allow changing the window right now.', next: 'It takes effect when you close the app and open it again.', work: 'Windows kept its taskbar visible. The option below may help.', fail: 'The window could not be changed.' }[S.full ? WinApp.mode : 'off'];
  return sw('full', 'Fill the whole screen') + (m ? `<p class="hi">${t(m)}</p>` : '') + (S.full && WinApp.mode == 'ask' ? `<div><button class="p" data-act="fullask">${ic('check')}${t('Allow')}</button></div>` : S.full && WinApp.mode == 'denied' ? `<div><button class="p" data-act="wman">${ic('tune')}${t('Permissions')}</button></div>` : '')
    + (S.full ? sw('top', 'Stay above the Windows taskbar') + `<p class="mute small">${t('Turn this on only if the Windows taskbar still pops up at the edge. With it the desktop can’t stay behind your programs: nothing can come in front of it, so it minimizes itself when you start a program or open a website.')}</p>` : '')
    + `<p class="mute small">${t('To leave: {k}, or the button in the Start menu.', { k: keyName(S.keys.full) })}</p>`;
}

/* ---- the row in Settings, and choosing from the installed programs ---- */
function winRow() {
  const b = (a, i, n, p) => `<button ${p ? 'class="p"' : ''} data-act="${a}">${ic(i)}${t(n)}</button>`, m = s => `<p class="mute">${t(s)}</p>`;
  if (WinApp.on) {
    if (WinApp.perm == 'granted') return m('On. One click starts installed programs, .exe files too.') + `<div class="row wrap">${b('wlist', 'plus', 'Add from installed programs', 1)}${b('wman', 'tune', 'Permissions')}</div>`;
    if (WinApp.perm == 'prompt') return m('Starting programs needs your permission. Claude asks for it in its own window.') + `<div>${b('wallow', 'check', 'Allow starting programs', 1)}</div>`;
    if (WinApp.perm == 'denied') return m('You have not allowed this app to start programs. App links still work the way they do in a browser.') + `<div>${b('wman', 'tune', 'Permissions', 1)}</div>`;
    return m('Claude does not allow starting programs in this window right now. Check that you are signed in, then open the app again.');
  }
  if (WinApp.os) return m('Starting programs works only on Windows.');
  if (WinApp.inst == 'available') return m('Install this page as an app. There it can start .exe programs, such as Chrome, once you allow it.') + `<div>${b('winst', 'download', 'Install as Windows app', 1)}</div>`;
  if (WinApp.inst == 'installed') return m('The app is installed on this computer. Programs start from there, not from this view.') + `<div>${b('wopen', 'app', 'Open the app', 1)}</div>`;
  return m('This view can’t start .exe programs. Open this page in the Claude desktop app on Windows, then choose “Install as app” in its menu.');
}
async function pickInstalled(app) {                       /* app: choose the program behind this one */
  say(t('Reading the installed programs')); let l;
  try { l = await WinApp.installed(true) } catch (e) { return say(/^EPERM/.test(e.message) ? t('Starting programs is not allowed yet.') : t('Windows did not return the list of programs.')) }
  const have = new Set(S.apps.map(a => a.x)), like = a => app && (fold(a.n).includes(fold(app.n)) || fold(app.n).includes(fold(a.n))); l = app ? [...l.filter(like), ...l.filter(a => !like(a))] : l.filter(a => !a.x || !have.has(a.x));
  ask({ title: app ? t('Which program is {n}?', { n: app.n }) : t('Add from installed programs'), ok: t(app ? 'Save and start' : 'Add'), fields: [{ k: 'l', type: 'checks', label: t('{n} programs found', { n: l.length }), v: [], find: 1, opts: l.map((a, i) => [i, a.n, '']) }],
    save: v => {
      if (app) { if (v.l.length != 1) return t('Choose one program.'); app.x = l[v.l[0]].x; if (l[v.l[0]].l) app.l = l[v.l[0]].l; WinApp.trust(app); form.after = () => run(app); return }
      if (!v.l.length) return t('Choose at least one program.'); for (const i of v.l) { const a = { id: uid(), n: l[i].n, i: guess(l[i].n, 'app'), l: l[i].l || '', u: '', x: l[i].x, ok: false }; S.apps.push(a); WinApp.trust(a) }
    } });
}
