'use strict';
/* what the page may ask for; it looks like the interface of the Claude app, so the page needs no second version */
const { contextBridge, ipcRenderer } = require('electron');
/* Electron puts its own words before a message; the page reads the code at its start */
const ask = (k, ...a) => ipcRenderer.invoke(k, ...a).catch(e => { throw new Error(String(e.message).replace(/^Error invoking remote method '\w+': (\w*Error: )?/, '')) });
const kids = new Map(); let n = 0;
ipcRenderer.on('kid', (e, id, k, ...a) => {
  const c = kids.get(id); if (!c) return;
  if (k == 'error') a = [new Error(a[0])];
  (c.on[k] || []).forEach(f => f(...a));
  if (k == 'exit' || k == 'error') setTimeout(() => kids.delete(id), 1000);
});
function spawn(cmd, args) {
  const id = ++n + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 7), c = { on: {} }; kids.set(id, c);
  const on = (k, f) => { (c.on[k] ||= []).push(f) };
  const up = ask('spawn', id, cmd, args || []).catch(e => { (c.on.error || []).forEach(f => f(e)) });
  return { stdout: { on: (k, f) => on('out', f) }, stderr: { on: (k, f) => on('err', f) }, on: (k, f) => on(k == 'close' ? 'exit' : k, f),
    stdin: { write: s => up.then(() => ask('write', id, s)), end: () => up.then(() => ask('close', id)) }, kill: () => up.then(() => ask('kill', id)) };
}
const all = () => ({ 'full-access': 'granted', overlay: 'granted', notifications: 'granted', shortcuts: 'unavailable', 'menu-bar': 'unavailable' });
const desktop = {
  own: true,
  install: { state: async () => 'installed', request: async () => 'installed' },
  permissions: { state: async k => k ? all()[k] : all(), request: async () => all(), manage: async () => {} },
  window: { setOptions: o => ask('setOptions', o), getOptions: () => ask('getOptions'), getBounds: () => ask('getBounds'), setBounds: b => ask('setBounds', b), hide: () => ask('hide') },
  /* the windows on the other screens: asks for them (or sends them away), and hears of every change */
  sides: { open: on => ask('sides', !!on), on: f => { ipcRenderer.on('sides', (e, l) => f(l)) } },
  app: { dock: { setIcon: async () => ({ written: false }) } },
  fs: { exists: p => ask('exists', p) },
  childProcess: { exec: (c, o) => ask('exec', c, o), spawn },
  os: { platform: () => ask('platform'), homedir: () => ask('homedir') },
  shell: { openPath: p => ask('openPath', p) },
  screen: { getAllDisplays: () => ask('displays') },
  yt: (k, a, b) => ask('yt', k, a, b),
  notification: { show: o => ask('note', o.body) }
};
contextBridge.exposeInMainWorld('claude', { use: async k => k == 'desktop' ? desktop : null });
