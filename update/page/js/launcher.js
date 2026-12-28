'use strict';
/* =====================================================================
   LAUNCHER: the only code that starts things outside this page.

   A web page can hand an address or an app link (discord://, steam://)
   to the browser. It can't run an .exe, and the browser never tells it
   whether a program really started. Everything here reports exactly that.

   IN THE WINDOWS APP a host is registered, which can run programs. The
   one in use is js/windows-app.js. Another could take its place:

     Launcher.registerHost({
       name: 'Windows app',
       can: app => !!app.x,                     // app.x = path of the .exe
       launch: async app => { await run(app.x) } // throw if it fails
     });

   An app record: {id, n: name, l: app link, u: web address, x: .exe path}
   ===================================================================== */
const Launcher = (() => {
  let host = null;
  const BLOCK = /^(javascript|data|vbscript|file|blob|about|view-source|filesystem|ms-msdt|search-ms|search|https?):/i;
  const framed = (() => { try { return window.self !== window.top } catch (e) { return true } })();

  /* 'discord' and 'discord://' both work; a path like C:\x or a script never does */
  function cleanLink(s) {
    s = String(s || '').trim();
    if (!s) return '';
    if (/^[a-z][a-z0-9+.-]+$/i.test(s)) s += '://';
    return /^[a-z][a-z0-9+.-]{1,30}:[^\s"'<>\\]*$/i.test(s) && !BLOCK.test(s) ? s.slice(0, 500) : '';
  }
  function cleanUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = 'https://' + u;
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : '' } catch (e) { return '' }
  }
  function click(href, target) {
    const a = document.createElement('a');
    a.href = href; a.target = target; a.rel = 'noopener noreferrer';
    document.body.append(a); a.click(); a.remove();
  }

  /* How this app would open right now: 'host' | 'link' | 'web' | 'none' */
  function plan(app) {
    if (host && host.can(app)) return 'host';
    if (app.l) return 'link';
    if (app.u) return 'web';
    return 'none';
  }

  /* Did the page lose focus shortly after? A hint that something opened, not proof. */
  const watch = ms => new Promise(done => {
    let left = false;
    const seen = () => { left = true }, hid = () => { if (document.hidden) left = true };
    window.addEventListener('blur', seen); document.addEventListener('visibilitychange', hid);
    setTimeout(() => {
      window.removeEventListener('blur', seen); document.removeEventListener('visibilitychange', hid);
      done(left);
    }, ms);
  });

  /* Resolves {status}:
     'started'    a host confirmed it
     'passed'     a host handed it to Windows, but can't see it running
     'busy'       a host is starting it already
     'failed'     a host tried and could not ({error})
     'sent'       the link was handed to the browser ({left}: focus moved away)
     'web'        a web address was opened
     'impossible' nothing here can start it */
  async function launch(app) {
    const how = plan(app);
    if (how == 'host') {
      try { const r = await host.launch(app); return { status: r == 'passed' || r == 'busy' ? r : 'started' } }
      catch (error) { return { status: 'failed', error } }
    }
    if (how == 'link') {
      const w = watch(1500);
      /* In a frame, a same-frame link could replace the whole page if it is refused. */
      click(app.l, framed ? '_blank' : '_self');
      return { status: 'sent', left: await w };
    }
    if (how == 'web') { web(app.u); return { status: 'web' } }
    return { status: 'impossible' };
  }
  const web = u => click(u, '_blank');

  return {
    plan, launch, web, cleanLink, cleanUrl,
    registerHost(h) { host = h; window.dispatchEvent(new Event('launcher-host')) },
    get hostName() { return host ? host.name : '' }
  };
})();
