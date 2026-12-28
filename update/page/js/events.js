'use strict';
/* =====================================================================
   EVENTS: what the calendar knows, without anything visible.
   Repeating, changing one or more occurrences, and .ics files.

   An event: {id, t: title, d: first day, a: start time ('' = all day), e: last day, b: end time,
              p: place, n: note, c: color, m: minutes of reminder before it (-1 = none),
              r: null or {f: d|w|m|y, n: every n-th, by: weekdays (0 = Monday), nth: n-th weekday of the month
                 (-1 = the last), until: last day, count: how many times},
              x: days left out, of/at: the series and the day a separately changed occurrence came from,
              u: its name in .ics files}
   Days are 'YYYY-MM-DD', times 'HH:MM', both in the time of this computer.
   ===================================================================== */
const Ev = (() => {
  const COLORS = ['auto', 'blue', 'teal', 'green', 'yellow', 'orange', 'red', 'pink', 'purple', 'gray'];
  const two = n => String(n).padStart(2, '0');
  const dn = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5), nd = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const wd = n => ((n + 3) % 7 + 7) % 7, add = (s, n) => nd(dn(s) + n);
  const isDay = s => typeof s == 'string' && /^(19|20|21)\d\d-\d\d-\d\d$/.test(s) && +s.slice(5, 7) <= 12 && +s.slice(5, 7) > 0 && +s.slice(8) > 0 && nd(dn(s)) == s;
  const isTime = s => typeof s == 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  const mins = s => +s.slice(0, 2) * 60 + +s.slice(3, 5), hm = n => two(Math.floor(n / 60) % 24) + ':' + two(n % 60);
  const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  const span = v => dn(v.e) - dn(v.d);

  /* ---- only clean data gets in, whatever a backup or a file holds ---- */
  function cleanRule(r, d) {
    if (!r || typeof r != 'object' || !['d', 'w', 'm', 'y'].includes(r.f)) return null;
    const by = r.f == 'w' && Array.isArray(r.by) ? [...new Set(r.by.filter(b => Number.isInteger(b) && b >= 0 && b < 7))].sort() : [];
    return { f: r.f, n: Math.min(99, Math.max(1, Math.round(+r.n) || 1)), by: r.f == 'w' ? by.length ? by : [wd(dn(d))] : [], nth: r.f == 'm' && [1, 2, 3, 4, 5, -1].includes(r.nth) ? r.nth : 0,
      until: isDay(r.until) ? r.until : '', count: isDay(r.until) ? 0 : Math.min(999, Math.max(0, Math.round(+r.count) || 0)) };
  }
  function clean(x, id) {
    if (!x || typeof x != 'object' || !isDay(x.d)) return null;
    const s = (v, n) => String(v ?? '').slice(0, n), okId = v => typeof v == 'string' && /^[a-z0-9]{1,20}$/.test(v) ? v : '';
    const a = isTime(x.a) ? x.a : '', v = { id: id || okId(x.id) || newId(), t: s(x.t, 300) || '?', d: x.d, a, e: isDay(x.e) && x.e >= x.d ? x.e : x.d, b: '', p: s(x.p, 300), n: s(x.n, 5000), c: COLORS.includes(x.c) ? x.c : 'auto',
      m: Number.isInteger(x.m) && x.m >= 0 && x.m <= 40320 ? x.m : -1, r: cleanRule(x.r, x.d), x: Array.isArray(x.x) ? [...new Set(x.x.filter(isDay))].slice(0, 2000) : [], of: okId(x.of), at: isDay(x.at) ? x.at : '', u: s(x.u, 300) };
    if (a) { v.b = isTime(x.b) ? x.b : a; if (v.e == v.d && v.b < a) v.b = a }
    if (!v.of || !v.at || v.r) v.of = v.at = ''; if (!v.r) v.x = [];
    return v;
  }
  const cleanAll = l => {
    const seen = new Set(), out = [];
    for (const x of (Array.isArray(l) ? l : []).slice(0, 10000)) { const v = clean(x); if (!v) continue; if (seen.has(v.id)) v.id = newId(); seen.add(v.id); out.push(v) }
    const by = new Map(out.map(v => [v.id, v])); for (const v of out) if (v.of && !by.get(v.of)?.r) v.of = v.at = '';
    return out;
  };
  /* the first day of a weekly event is one of its chosen weekdays */
  function fit(v) {
    if (v.r?.f == 'w' && !v.r.by.includes(wd(dn(v.d)))) { const s = span(v); let n = dn(v.d); while (!v.r.by.includes(wd(n))) n++; v.d = nd(n); v.e = nd(n + s) }
    return v;
  }

  /* ---- repeating ---- */
  const days = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  function nthDay(y, m, nth, w) {
    const first = Date.UTC(y, m, 1) / 864e5, d = 1 + (w - wd(first) + 7) % 7 + (nth > 0 ? nth - 1 : 0) * 7;
    if (nth > 0) return d <= days(y, m) ? first + d - 1 : null;
    let k = d; while (k + 7 <= days(y, m)) k += 7; return first + k - 1;
  }
  /* the first days (as numbers) of the occurrences between two days, both included */
  function starts(v, from, to) {
    const s = dn(v.d), r = v.r; if (!r) return s >= from && s <= to ? [s] : [];
    const end = r.until ? Math.min(to, dn(r.until)) : to, out = [], left = new Set(v.x); let k = 0;
    const put = n => { if (n < s) return true; if (n > end || r.count && ++k > r.count) return false; if (n >= from && !left.has(nd(n))) out.push(n); return true };
    if (end < s) return out;
    if (r.f == 'd') { for (let i = r.count ? 0 : Math.max(0, Math.floor((from - s) / r.n)); put(s + i * r.n); i++); return out }
    if (r.f == 'w') {
      const w = s - wd(s), by = r.by.length ? r.by : [wd(s)];
      for (let i = r.count ? 0 : Math.max(0, Math.floor((from - w) / 7 / r.n)); ; i++) for (const b of by) if (!put(w + i * 7 * r.n + b)) return out;
    }
    const y = +v.d.slice(0, 4), m = +v.d.slice(5, 7) - 1, day = +v.d.slice(8), step = r.f == 'y' ? 12 * r.n : r.n, f = nd(Math.max(from, s));
    for (let i = r.count ? 0 : Math.max(0, Math.floor(((+f.slice(0, 4) - y) * 12 + +f.slice(5, 7) - 1 - m) / step)); ; i++) {
      const q = m + i * step, Y = y + Math.floor(q / 12), M = q % 12, first = Date.UTC(Y, M, 1) / 864e5; if (first > end) return out;
      const n = r.nth ? nthDay(Y, M, r.nth, wd(s)) : day <= days(Y, M) ? first + day - 1 : null;
      if (n !== null && !put(n)) return out;
    }
  }
  const occ = (v, n) => ({ v, d: nd(n), e: nd(n + span(v)), key: v.id + '@' + nd(n) });
  const order = (x, y) => x.d.localeCompare(y.d) || (x.v.a > '') - (y.v.a > '') || x.v.a.localeCompare(y.v.a) || x.v.t.localeCompare(y.v.t);
  /* everything that touches the days from..to */
  const between = (l, from, to) => { const a = dn(from), b = dn(to); return l.flatMap(v => starts(v, a - span(v), b).map(n => occ(v, n))).sort(order) };
  /* the next one from a day on, or else the last one */
  function near(v, day) {
    const s = dn(v.d), n = dn(day), a = starts(v, n - span(v), Math.max(n, s) + (v.r?.f == 'y' || v.r?.n > 12 ? 366 * 8 * v.r.n : 800)); if (a.length) return occ(v, a[0]);
    const b = starts(v, s, n); return occ(v, b.length ? b[b.length - 1] : s);
  }

  /* ---- changing: this one, this and later ones, or all. l = the list of events, changed in place ---- */
  const get_ = (l, id) => l.find(v => v.id == id);
  /* a separately changed occurrence stands for its place in the series */
  const seat = (l, v, day) => { const s = v.of && get_(l, v.of); return s ? { s, day: v.at, own: v } : { s: v, day, own: null } };
  const isSeries = (l, v) => !!(v.r || v.of && get_(l, v.of));
  const drop_ = (l, f) => { for (let i = l.length; i--;) if (f(l[i])) l.splice(i, 1) };
  const before = (s, day) => starts({ ...s, x: [] }, dn(s.d), dn(day) - 1).length;
  /* ends the series before this day; returns what a new series from this day on needs */
  function cut(s, day) {
    const k = before(s, day), r = s.r, rest = { r: { ...r, by: [...r.by], count: r.count ? r.count - k : 0 }, x: s.x.filter(d => d >= day) };
    s.r = r.count ? { ...r, count: k } : { ...r, until: nd(dn(day) - 1) }; s.x = s.x.filter(d => d < day); return rest;
  }
  function remove(l, id, day, scope) {
    const v = get_(l, id); if (!v) return; const { s, day: at, own } = seat(l, v, day);
    if (!s.r || own && scope == 'this') return drop_(l, x => x == v);
    if (scope == 'later' && !before(s, at)) scope = 'all';
    if (scope == 'this') { s.x.push(at); if (!starts(s, dn(s.d), dn(s.d) + 366 * 60).length && !l.some(x => x.of == s.id)) drop_(l, x => x == s); return }
    if (scope == 'later') { cut(s, at); return drop_(l, x => x.of == s.id && x.at >= at) }
    drop_(l, x => x == s || x.of == s.id);
  }
  /* P: {t, p, n, c, m} new values; T: {dd: days moved, a, b, span}; r: a new rule or null. Only what changed is given. */
  const words = (v, P) => { for (const k of ['t', 'p', 'n', 'c', 'm']) if (k in P) v[k] = P[k] };
  function time(v, T) {
    if (!T) return; v.d = add(v.d, T.dd); v.e = add(v.d, T.span); v.a = T.a; v.b = T.b;
    if (T.dd && v.r) { if (v.r.f == 'w') v.r.by = v.r.by.map(b => ((b + T.dd) % 7 + 7) % 7).sort(); if (v.r.until) v.r.until = add(v.r.until, T.dd); if (v.r.nth) v.r.nth = v.r.nth < 0 && +v.d.slice(8) + 7 > days(+v.d.slice(0, 4), +v.d.slice(5, 7) - 1) ? -1 : Math.ceil(+v.d.slice(8) / 7) }
    v.x = v.x.map(d => add(d, T.dd));
  }
  function change(l, id, day, P, scope) {
    const v = get_(l, id); if (!v) return null; const { s, day: at, own } = seat(l, v, day);
    if (!s.r || own && scope == 'this') { words(v, P); time(v, P.T); if ('r' in P) { v.r = P.r; v.of = v.at = '' } return fit(v) }
    if (scope == 'later' && !before(s, at)) scope = 'all';
    if (scope == 'this') {
      const n = { ...s, id: newId(), d: at, e: add(at, span(s)), r: null, x: [], of: s.id, at }; words(n, P); time(n, P.T); s.x.push(at); l.push(n); return n;
    }
    let n = s;
    if (scope == 'later') {
      const rest = cut(s, at); n = { ...s, id: newId(), u: '', d: at, e: add(at, span(s)), r: rest.r, x: rest.x }; l.push(n);
      for (const o of l) if (o.of == s.id && o.at >= at) o.of = n.id;
    }
    if ('r' in P && !P.r) {                                /* no longer repeats: the chosen day stays, separately changed ones live on */
      for (const o of l) if (o.of == n.id && o != own) o.of = o.at = ''; if (own) drop_(l, x => x == own);
      n.d = own ? own.d : at; n.e = add(n.d, own ? span(own) : span(n)); if (own) { n.a = own.a; n.b = own.b } n.r = null; n.x = [];
    } else for (const o of l) if (o.of == n.id) { words(o, P); if (P.T) o.at = add(o.at, P.T.dd) }
    words(n, P); time(n, P.T); if (P.r) n.r = P.r; if (own && P.T) time(own, P.T); return fit(n);
  }

  /* ---- .ics: writing ---- */
  const CSS = { blue: 'royalblue', teal: 'teal', green: 'green', yellow: 'gold', orange: 'darkorange', red: 'crimson', pink: 'hotpink', purple: 'purple', gray: 'gray' }, DAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const NEAR = { blue: 'blue|navy|dodgerblue|steelblue|cornflowerblue|skyblue|deepskyblue', teal: 'turquoise|darkcyan|cyan|aqua', green: 'lime|limegreen|seagreen|darkgreen|olive', yellow: 'yellow|khaki', orange: 'orange|tomato|coral', red: 'red|darkred|firebrick', pink: 'pink|deeppink|magenta|fuchsia', purple: 'violet|indigo|darkviolet|mediumpurple|slateblue', gray: 'grey|silver|black' };
  const esc_ = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const fold_ = s => { const e = new TextEncoder(); let out = '', n = 0; for (const c of s) { const k = e.encode(c).length; if (n + k > 73) { out += '\r\n '; n = 1 } out += c; n += k } return out };
  const flat = d => d.replace(/-/g, ''), at_ = (d, a) => flat(d) + (a ? 'T' + a.replace(':', '') + '00' : '');
  function write(l) {
    const o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Desktop manager//Calendar//EN', 'CALSCALE:GREGORIAN'], now = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), D = a => a ? ':' : ';VALUE=DATE:';
    for (const v of l) {
      const s = v.of && get_(l, v.of), src = s || v;
      o.push('BEGIN:VEVENT', 'UID:' + esc_(src.u || src.id + '@desktop-manager'), 'DTSTAMP:' + now, 'SUMMARY:' + esc_(v.t), 'DTSTART' + D(v.a) + at_(v.d, v.a), 'DTEND' + D(v.a) + at_(v.a ? v.e : add(v.e, 1), v.b));
      if (s) o.push('RECURRENCE-ID' + D(s.a) + at_(v.at, s.a));
      if (v.r) {
        const r = v.r; let q = 'FREQ=' + { d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' }[r.f] + (r.n > 1 ? ';INTERVAL=' + r.n : '');
        if (r.f == 'w') q += ';BYDAY=' + r.by.map(b => DAY[b]).join() + ';WKST=MO'; if (r.nth) q += ';BYDAY=' + r.nth + DAY[wd(dn(v.d))];
        if (r.until) q += ';UNTIL=' + at_(r.until, v.a && '23:59'); if (r.count) q += ';COUNT=' + r.count; o.push('RRULE:' + q);
        const own = new Set(l.filter(x => x.of == v.id).map(x => x.at)), x = v.x.filter(d => !own.has(d)).sort(); if (x.length) o.push('EXDATE' + D(v.a) + x.map(d => at_(d, v.a)).join());
      }
      if (v.p) o.push('LOCATION:' + esc_(v.p)); if (v.n) o.push('DESCRIPTION:' + esc_(v.n)); if (CSS[v.c]) o.push('COLOR:' + CSS[v.c]);
      if (v.m >= 0) { const k = (v.a ? 0 : 540) - v.m; o.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc_(v.t), 'TRIGGER:' + (k < 0 ? '-' : '') + 'PT' + Math.abs(k) + 'M', 'END:VALARM') }
      o.push('END:VEVENT');
    }
    return [...o, 'END:VCALENDAR', ''].map(fold_).join('\r\n');
  }

  /* ---- .ics: reading ---- */
  const ZONE = { 'utc': 'UTC', 'central europe': 'Europe/Budapest', 'central european': 'Europe/Warsaw', 'w. europe': 'Europe/Berlin', 'romance': 'Europe/Paris', 'gmt': 'Europe/London', 'greenwich': 'Atlantic/Reykjavik', 'e. europe': 'Europe/Chisinau', 'fle': 'Europe/Kiev', 'gtb': 'Europe/Bucharest', 'turkey': 'Europe/Istanbul', 'russian': 'Europe/Moscow', 'israel': 'Asia/Jerusalem', 'arabian': 'Asia/Dubai', 'india': 'Asia/Kolkata', 'china': 'Asia/Shanghai', 'tokyo': 'Asia/Tokyo', 'aus eastern': 'Australia/Sydney', 'eastern': 'America/New_York', 'central': 'America/Chicago', 'mountain': 'America/Denver', 'pacific': 'America/Los_Angeles' };
  const zoneName = s => { s = String(s || '').replace(/^"|"$/g, ''); for (const z of [s, /[A-Z]\w+\/[\w+-]+(\/[\w+-]+)?$/.exec(s)?.[0], ZONE[s.toLowerCase().replace(/ standard time$/, '')]]) if (z) try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return z } catch (e) {} return '' };
  function offset(ms, zone) { const p = {}; for (const q of new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(ms)) p[q.type] = +q.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms }
  const here = d => ({ d: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, a: two(d.getHours()) + ':' + two(d.getMinutes()) });
  /* a DTSTART-like value as a day and time of this computer */
  function moment(val, par, bad) {
    const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(val.trim()); if (!m) return null;
    const d = `${m[1]}-${m[2]}-${m[3]}`; if (!isDay(d)) return null; if (!m[4]) return { d, a: '' };
    const a = m[4] + ':' + m[5]; if (!isTime(a)) return null; const u = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
    if (m[7]) return here(new Date(u)); if (!par.TZID) return { d, a };
    const z = zoneName(par.TZID); if (!z) { bad.zone++; return { d, a } }
    let ms = u - offset(u, z); ms = u - offset(ms, z); return here(new Date(ms));
  }
  const length_ = s => { const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(s.trim()); return m ? (m[1] == '-' ? -1 : 1) * ((+m[2] || 0) * 10080 + (+m[3] || 0) * 1440 + (+m[4] || 0) * 60 + (+m[5] || 0)) : null };
  /* null: this page can't repeat things that way */
  function rule(s, v, first, bad) {
    const q = {}; for (const p of s.toUpperCase().split(';')) { const [k, x] = p.split('='); if (k) q[k.trim()] = (x || '').trim() }
    const f = { DAILY: 'd', WEEKLY: 'w', MONTHLY: 'm', YEARLY: 'y' }[q.FREQ], shift = dn(v.d) - dn(first), out = { f, n: +(q.INTERVAL || 1), by: [], nth: 0, until: '', count: +(q.COUNT || 0) }; if (!f) return null;
    if (q.BYWEEKNO || q.BYYEARDAY || q.BYHOUR || q.BYMINUTE || q.BYSECOND || out.n > 99 || out.count > 999) return null;
    const bd = q.BYDAY ? q.BYDAY.split(',').map(x => /^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/.exec(x)) : []; if (bd.includes(null)) return null;
    if (f == 'w') { if (bd.some(b => b[1]) || q.BYSETPOS || q.BYMONTH || q.BYMONTHDAY || q.WKST && q.WKST != 'MO' && out.n > 1 && bd.length > 1) return null; out.by = bd.map(b => ((DAY.indexOf(b[2]) + shift) % 7 + 7) % 7) }
    else if (f == 'd') { if (q.BYSETPOS || q.BYMONTH || q.BYMONTHDAY || bd.some(b => b[1])) return null; if (bd.length) { if (out.n > 1) return null; out.f = 'w'; out.by = bd.map(b => ((DAY.indexOf(b[2]) + shift) % 7 + 7) % 7) } }
    else {
      const day = +first.slice(8), mon = +first.slice(5, 7); if (q.BYMONTHDAY && +q.BYMONTHDAY != day || q.BYMONTH && (f == 'm' || +q.BYMONTH != mon)) return null;
      if (bd.length) { const nth = +(bd[0][1] || q.BYSETPOS || 0); if (f == 'y' || bd.length > 1 || shift || ![1, 2, 3, 4, 5, -1].includes(nth) || DAY.indexOf(bd[0][2]) != wd(dn(first))) return null; out.nth = nth } else if (q.BYSETPOS) return null;
      if (shift) return null;
    }
    if (q.UNTIL) { const u = moment(q.UNTIL, {}, bad); if (!u) return null; out.until = u.a && v.a && u.a < v.a ? add(u.d, -1) : u.d; if (out.until < v.d) out.until = v.d; out.count = 0 }
    return cleanRule(out, v.d);
  }
  /* {list, rules: events whose repeating could not be kept, zone: unknown time zones, skip: unreadable ones}, or null */
  function read(text) {
    if (!/BEGIN:VCALENDAR/i.test(text)) return null;
    const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), bad = { zone: 0 }, res = { list: [], rules: 0, zone: 0, skip: 0 }; let e = null, al = null, deep = 0;
    const un = s => s.replace(/\\([nN,;\\])/g, (m, c) => /n/i.test(c) ? '\n' : c), all = [];
    for (const line of lines) {
      const m = /^([\w-]+)((?:;[^=;:]+=(?:"[^"]*"|[^;:"]*)(?:,"[^"]*")*)*):([\s\S]*)$/.exec(line); if (!m) continue; const k = m[1].toUpperCase(), val = m[3], par = {};
      for (const p of m[2].match(/;[^=;:]+=(?:"[^"]*"|[^;:]*)/g) || []) { const i = p.indexOf('='); par[p.slice(1, i).toUpperCase()] = p.slice(i + 1).replace(/^"|"$/g, '') }
      if (k == 'BEGIN') { const w = val.trim().toUpperCase(); if (w == 'VEVENT') { e = { x: [] }; al = null; deep = 0 } else if (e) { deep++; if (w == 'VALARM') al = {} } continue }
      if (k == 'END') { const w = val.trim().toUpperCase(); if (w == 'VEVENT' && e) { all.push(e); e = null } else if (e) { deep--; if (w == 'VALARM' && al) { e.al ??= al.t; al = null } } continue }
      if (!e) continue; if (deep) { if (al && k == 'TRIGGER' && par.RELATED != 'END') al.t = [val, par]; continue }
      if (k == 'EXDATE') e.x.push(...val.split(',').map(x => [x, par])); else if (!(k in e)) e[k] = [val, par];
    }
    const by = {}, over = [];
    for (const q of all.slice(0, 5000)) {
      if (/^CANCELLED$/i.test(q.STATUS?.[0].trim() || '')) { const at = q['RECURRENCE-ID'] && moment(...q['RECURRENCE-ID'], bad); if (at) over.push({ u: un(q.UID?.[0] || ''), at: at.d }); continue }
      const s = q.DTSTART && moment(...q.DTSTART, bad); if (!s) { res.skip++; continue }
      const v = { t: un(q.SUMMARY?.[0] || '').trim(), d: s.d, a: s.a, e: s.d, b: s.a, p: un(q.LOCATION?.[0] || '').trim(), n: un(q.DESCRIPTION?.[0] || '').trim(), m: -1, u: un(q.UID?.[0] || ''), x: [] };
      let end = q.DTEND && moment(...q.DTEND, bad); const len = !end && q.DURATION ? length_(q.DURATION[0]) : null;
      if (len > 0) { const z = (s.a ? mins(s.a) : 0) + len; end = { d: add(s.d, Math.floor(z / 1440)), a: s.a && hm(z % 1440) } }
      if (end) { if (s.a) { v.e = end.d; v.b = end.a || '00:00' } else v.e = end.d > s.d ? add(end.d, -1) : s.d }
      const col = (q.COLOR?.[0] || '').trim().toLowerCase(); v.c = COLORS.find(c => CSS[c] == col || NEAR[c]?.split('|').includes(col)) || 'auto';
      if (q.al) { const [z, p] = q.al, k = length_(z); if (k !== null) v.m = Math.max(0, (s.a ? 0 : 540) - k); else { const f = moment(z, p, bad); if (f) v.m = Math.max(0, (dn(s.d) - dn(f.d)) * 1440 + mins(s.a || '09:00') - mins(f.a || '09:00')) } }
      if (q['RECURRENCE-ID']) { const at = moment(...q['RECURRENCE-ID'], bad); if (at) { over.push({ u: v.u, at: at.d, v }); continue } }
      if (q.RRULE) { const f = q.DTSTART[0].trim(), r = rule(q.RRULE[0], v, `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6, 8)}`, bad); if (r) v.r = r; else res.rules++ } else if (q.RDATE) res.rules++;
      if (v.r) v.x = q.x.map(([z, p]) => moment(z, p, bad)?.d).filter(Boolean);
      const c = clean(v, newId()); if (!c) { res.skip++; continue } fit(c); res.list.push(c); if (c.u) by[c.u] = c;
    }
    for (const o of over) { const s = by[o.u]; if (s?.r) { if (!s.x.includes(o.at)) s.x.push(o.at) } if (!o.v) continue; const c = clean({ ...o.v, of: s?.r ? s.id : '', at: o.at }, newId()); if (c) res.list.push(c); else res.skip++ }
    res.zone = bad.zone; return res;
  }

  return { COLORS, dn, nd, wd, add, mins, hm, span, isDay, isTime, newId, clean, cleanAll, cleanRule, fit, starts, between, near, isSeries, before, remove, change, write, read, nthDay, days };
})();
