// שולח התראות לטלפונים של המשפחה. רץ כל 5 דקות דרך GitHub Actions.
// קורא את המשימות מ-Firebase לפי קוד המשפחה (סוד FAMILY_CODE), ושולח Web Push לכל מכשיר רשום.
import webpush from 'web-push';
import {travel} from './travel.mjs';
const KEY = 'AIzaSyAq01M6BqUYc-p_8G6anUZ-xOoZgNNysPQ', PROJECT = 'amsalem-tasks';
const CODE = (process.env.FAMILY_CODE || '').trim();
if (CODE.length < 24) { console.error('FAMILY_CODE חסר'); process.exit(1); }
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/families/${CODE}/`;
const APP = 'https://shimonamsalem1989-droid.github.io/shimonamsalem/';

const fromFs = v => { if (!v) return null; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null; if ('timestampValue' in v) return v.timestampValue; if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFs); if ('mapValue' in v) return obj(v.mapValue.fields); return null; };
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromFs(v)]));
const toFs = x => x === null || x === undefined ? {nullValue: null} : typeof x === 'boolean' ? {booleanValue: x} : typeof x === 'number' ? (Number.isInteger(x) ? {integerValue: String(x)} : {doubleValue: x}) : typeof x === 'string' ? {stringValue: x} : Array.isArray(x) ? {arrayValue: {values: x.map(toFs)}} : {mapValue: {fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, toFs(v)]))}};
async function list(col){ const out = []; let tok = ''; do { const r = await fetch(BASE + col + '?pageSize=300&key=' + KEY + (tok ? '&pageToken=' + tok : '')); const j = await r.json(); if (j.error) throw new Error(col + ': ' + j.error.message); (j.documents || []).forEach(d => out.push({id: d.name.split('/').pop(), ...obj(d.fields)})); tok = j.nextPageToken || ''; } while (tok); return out; }
async function get(path){ const r = await fetch(BASE + path + '?key=' + KEY); if (r.status === 404) return null; const j = await r.json(); if (j.error) throw new Error(path + ': ' + j.error.message); return obj(j.fields); }
async function put(path, o){ const r = await fetch(BASE + path + '?key=' + KEY, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toFs(v)]))})}); if (!r.ok) throw new Error('write ' + path + ' ' + r.status); }
async function patch(path, o){ const q = Object.keys(o).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&'); const r = await fetch(BASE + path + '?key=' + KEY + '&' + q, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toFs(v)]))})}); if (!r.ok) throw new Error('patch ' + path + ' ' + r.status); }
async function del(path){ await fetch(BASE + path + '?key=' + KEY, {method: 'DELETE'}).catch(() => {}); }

// זמן ישראל
const fmtIL = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
const partsIL = ms => Object.fromEntries(fmtIL.formatToParts(ms).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
const offIL = ms => { const p = partsIL(ms); return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 6e4) * 6e4) / 6e4); };
const ilToMs = (date, time) => { const [y, m, d] = date.split('-').map(Number), [hh, mm] = time.split(':').map(Number); const g = Date.UTC(y, m - 1, d, hh, mm); return g - offIL(g - offIL(g) * 6e4) * 6e4; };
const now = Date.now(), P = partsIL(now), T0 = `${P.year}-${P.month}-${P.day}`, DOW = new Date(Date.UTC(+P.year, +P.month - 1, +P.day)).getUTCDay();
const hm = ms => { const p = partsIL(ms); return p.hour + ':' + p.minute; };

const CITIES = {'ירושלים':[31.778,35.235,40],'תל אביב':[32.085,34.781,18],'חיפה':[32.794,34.989,30],'באר שבע':[31.252,34.791,18],'אשדוד':[31.804,34.655,18],'אשקלון':[31.668,34.571,18],'נתיבות':[31.42,34.59,18],'שדרות':[31.525,34.596,18],'אופקים':[31.314,34.62,18],'קריית גת':[31.61,34.764,18],'רחובות':[31.894,34.811,18],'ראשון לציון':[31.969,34.804,18],'פתח תקווה':[32.087,34.887,18],'בני ברק':[32.083,34.833,18],'נתניה':[32.321,34.853,18],'מודיעין':[31.898,35.01,18],'טבריה':[32.795,35.531,18],'צפת':[32.965,35.496,18],'אילת':[29.558,34.952,18]};
const RAD = Math.PI / 180;
function sunUTC(iso, lat, lon, alt){
  const [y, m, d] = iso.split('-').map(Number);
  const N = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), lh = lon / 15, t = N + (18 - lh) / 24, M = 0.9856 * t - 3.289;
  let L = (M + 1.916 * Math.sin(M * RAD) + 0.020 * Math.sin(2 * M * RAD) + 282.634) % 360; if (L < 0) L += 360;
  let RA = (Math.atan(0.91764 * Math.tan(L * RAD)) / RAD + 360) % 360; RA = (RA + Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90) / 15;
  const sd = 0.39782 * Math.sin(L * RAD), cd = Math.cos(Math.asin(sd)), ch = (Math.sin(alt * RAD) - sd * Math.sin(lat * RAD)) / (cd * Math.cos(lat * RAD));
  if (ch > 1 || ch < -1) return null;
  let UT = (Math.acos(ch) / RAD / 15 + RA - 0.06571 * t - 6.622 - lh) % 24; if (UT < 0) UT += 24;
  return new Date(Date.UTC(y, m - 1, d) + UT * 3600e3);
}

const main = async () => {
  const [settings, push] = [await get('settings/main') || {}, await get('meta/push')];
  if (!push || !push.privateKey) { console.log('אין מפתחות push'); return; }
  webpush.setVapidDetails(APP, push.publicKey, push.privateKey);
  const devices = await list('devices');
  if (!devices.length) { console.log('אין מכשירים רשומים'); return; }
  const tasks = await list('tasks'), members = Array.isArray(settings.members) ? settings.members : [];
  const WHO = {me: settings.me || 'שמעון', her: settings.her || 'שירן'};
  const msgs = [];
  const remsOf = t => { if (String(t.remind) === '0') return []; const a = String(t.remind || '').split(',').map(Number).filter(n => n > 0); return a.length ? [...new Set(a)].sort((x, y) => y - x) : (t.time && settings.rem30 !== false ? [30] : []); };
  for (const t of tasks) {
    if (t.done || !t.due || !t.time || !/^\d{4}-\d\d-\d\d$/.test(t.due) || !/^\d\d:\d\d$/.test(t.time)) continue;
    const rs = remsOf(t); if (!rs.length) continue;
    const start = ilToMs(t.due, t.time);
    const rem = rs.filter(r => now >= start - r * 6e4).pop(); /* ההתראה הקרובה ביותר שהגיע זמנה */
    if (rem && now < start) {
      const roles = t.who === 'me' ? ['me'] : t.who === 'her' ? ['her'] : (!t.who || t.who === 'both') ? ['me', 'her'] : [];
      if (!roles.length) continue;
      const mins = Math.max(1, Math.round((start - now) / 6e4));
      msgs.push({key: 't|' + t.id + '|' + t.due + '|' + t.time + '|' + rem, roles, title: '🔔 ' + t.title, body: (mins >= 1380 ? 'מחר' : mins >= 60 ? 'בעוד ' + Math.round(mins / 60 * 10) / 10 + ' שעות' : 'בעוד ' + mins + ' דקות') + ' · ' + t.time});
    }
  }
  // 🚗 מתי לצאת: לפי זמן הנסיעה שהאפליקציה חישבה (travM), או חישוב כאן מכתובת הבית
  if (settings.leaveAlert !== false) for (const t of tasks) {
    try {
      if (t.done || t.due !== T0 || !/^\d\d:\d\d$/.test(t.time || '')) continue;
      const place = String(t.place || '').trim(); if (!place && !(+t.travM)) continue;
      const roles = t.who === 'me' ? ['me'] : t.who === 'her' ? ['her'] : (!t.who || t.who === 'both') ? ['me', 'her'] : [];
      if (!roles.length) continue;
      const start = ilToMs(t.due, t.time); if (start < now || start - now > 4 * 36e5) continue;
      let m = +t.travM || 0;
      if (place && settings.homeAddr && (!m || now - (+t.travAt || 0) > 3 * 36e5)) { const r = await travel(settings.homeAddr, place); if (r) { m = r; await patch('tasks/' + t.id, {travM: m, travAt: now, travO: 'home'}); } }
      if (!m) continue;
      const leave = start - m * 6e4;
      if (now >= leave - 45 * 6e4 && now < start - 5 * 6e4) msgs.push({key: 'lv|' + t.id + '|' + t.due + '|' + t.time, roles, title: '🚗 לצאת ב-' + hm(leave) + (now >= leave ? ' · עכשיו!' : ''), body: t.title + (place ? ' · ' + place : '') + ' · ' + m + ' דק׳ נסיעה · מתחיל ב-' + t.time});
    } catch(e){ console.log('leave', t.id, e.message); }
  }
  // 🆕 משימה חדשה שבן/בת הזוג הוסיפו לך, ו💬 הערה חדשה על משימה
  const other = r => r === 'me' ? 'her' : 'me';
  for (const t of tasks) {
    if (t.done) continue;
    if ((t.by === 'me' || t.by === 'her') && now - (+t.created || 0) < 3 * 36e5 && (t.who === other(t.by) || t.who === 'both'))
      msgs.push({key: 'new|' + t.id, roles: [other(t.by)], title: '🆕 ' + WHO[t.by] + ' הוסיפ' + (t.by === 'her' ? 'ה' : '') + ' לך משימה', body: t.title + (t.due ? ' · ' + t.due.split('-').reverse().slice(0, 2).join('/') : '') + (t.time ? ' ' + t.time : '')});
    const cs = Array.isArray(t.comments) ? t.comments : [], c = cs[cs.length - 1];
    if (c && (c.by === 'me' || c.by === 'her') && now - (+c.at || 0) < 3 * 36e5)
      msgs.push({key: 'c|' + t.id + '|' + c.at, roles: [other(c.by)], title: '💬 ' + WHO[c.by] + ' על "' + String(t.title).slice(0, 40) + '"', body: String(c.t || '').slice(0, 140)});
  }
  // 🤝 בקשה לקחת משימה, ותשובה עליה
  for (const t of tasks) {
    const a = t.ask; if (t.done || !a || (a.from !== 'me' && a.from !== 'her')) continue;
    const o = other(a.from), g = (r, m, f) => r === 'her' ? f : m;
    if (a.st === 'wait' && now - (+a.at || 0) < 6 * 36e5) msgs.push({key: 'ask|' + t.id + '|' + a.at, roles: [o], title: '🤝 ' + WHO[a.from] + ' ' + g(a.from, 'מבקש', 'מבקשת') + ' ' + g(o, 'שתיקח', 'שתיקחי') + ' משימה', body: t.title});
    if ((a.st === 'ok' || a.st === 'no') && now - (+a.rAt || 0) < 3 * 36e5) msgs.push({key: 'askr|' + t.id + '|' + a.rAt, roles: [a.from], title: a.st === 'ok' ? '👍 ' + WHO[o] + ' ' + g(o, 'לקח', 'לקחה') + ' את המשימה' : '🙅 ' + WHO[o] + ' לא ' + g(o, 'יכול', 'יכולה') + ' – המשימה חזרה אליך', body: t.title});
  }
  // ☀️ הודעת בוקר: 7:30–10:00, פעם ביום לכל אחד, עם המשימות שלו להיום
  const hmNow = P.hour + ':' + P.minute;
  if (settings.morningPush !== false && hmNow >= '07:30' && hmNow < '10:00') {
    for (const role of ['me', 'her']) {
      const mine = tasks.filter(t => !t.done && t.due && (t.who === role || t.who === 'both' || !t.who));
      const td = mine.filter(t => t.due === T0).sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : 1), late = mine.filter(t => t.due < T0);
      if (!td.length && !late.length) continue;
      const body = (td.length ? 'היום: ' + td.slice(0, 4).map(t => t.title + (t.time ? ' ' + t.time : '')).join(' · ') + (td.length > 4 ? ' ועוד ' + (td.length - 4) : '') : 'אין משימות חדשות להיום') + (late.length ? ' | ⏰ ' + late.length + ' באיחור' : '');
      msgs.push({key: 'morning|' + T0 + '|' + role, roles: [role], title: '☀️ בוקר טוב ' + (role === 'me' ? (settings.meName || 'שמעון') : (settings.herName || 'שירן')), body});
    }
  }
  if (settings.urn !== false && DOW === 5) {
    const [lat, lon, off] = CITIES[CITIES[settings.city] ? settings.city : 'תל אביב'], ss = sunUTC(T0, lat, lon, -0.833);
    if (ss) { const cand = ss.getTime() - off * 6e4; if (now >= cand - 30 * 6e4 && now < cand) msgs.push({key: 'urn|' + T0, roles: ['me', 'her'], title: '🫖 להדליק את המיחם', body: 'שבת נכנסת ב-' + hm(cand) + '. שבת שלום!'}); }
  }
  let sent = 0;
  for (const m of msgs) {
    const lid = 'pushlog/' + encodeURIComponent(m.key.replace(/\//g, '_'));
    if (await get(lid)) continue;
    await put(lid, {at: now, key: m.key});
    for (const d of devices.filter(d => m.roles.includes(d.role || 'me') && d.sub && d.sub.endpoint)) {
      try { await webpush.sendNotification(d.sub, JSON.stringify({title: m.title, body: m.body, tag: m.key}), {TTL: 3600, urgency: 'high'}); sent++; }
      catch(e){ console.log('device', d.id, e.statusCode || e.message); if (e.statusCode === 404 || e.statusCode === 410) await del('devices/' + d.id); }
    }
  }
  // ניקוי יומן ישן
  if (P.hour === '03' && +P.minute < 5) for (const l of await list('pushlog')) if (now - (l.at || 0) > 7 * 864e5) await del('pushlog/' + l.id);
  console.log(`${T0} ${hm(now)} · ${devices.length} מכשירים · ${msgs.length} התראות פתוחות · נשלחו ${sent}`);
};
main().catch(e => { console.error(e.message); process.exit(1); });
