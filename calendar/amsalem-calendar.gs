/**
 * אמסלם משימות → יומן Google
 * מעתיק כל 5 דקות את המשימות מהאפליקציה ליומן Google שלך (חינם, רץ בחשבון Google שלך).
 * משימה חדשה / שינוי / מחיקה / סימון "בוצע" באפליקציה מתעדכנים ביומן אוטומטית.
 *
 * התקנה (פעם אחת, מהמחשב):
 * 1. נכנסים ל-https://script.google.com ← "פרויקט חדש".
 * 2. מוחקים את מה שכתוב ומדביקים את כל הקובץ הזה.
 * 3. בשורה FAMILY_CODE למטה מדביקים את קוד המשפחה (מה שאחרי #f= בקישור של האפליקציה).
 * 4. שומרים (Ctrl+S), בוחרים למעלה את הפונקציה setup ולוחצים "הפעלה" (Run).
 * 5. מאשרים את ההרשאות (Advanced ← Go to project ← Allow).
 * זהו. מעכשיו זה רץ לבד כל 5 דקות.
 */
const FAMILY_CODE = 'PASTE_FAMILY_CODE_HERE';
const API_KEY = 'AIzaSyAq01M6BqUYc-p_8G6anUZ-xOoZgNNysPQ';
const TZ = 'Asia/Jerusalem';
const BASE = 'https://firestore.googleapis.com/v1/projects/amsalem-tasks/databases/(default)/documents/families/' + FAMILY_CODE + '/';
const MARK = 'אמסלם משימות';

function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncTasks').timeBased().everyMinutes(5).create();
  syncTasks();
  Logger.log('מוכן ✓ הסנכרון ירוץ כל 5 דקות.');
}

function stopSync() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  Logger.log('הסנכרון הופסק.');
}

function syncTasks() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const settings = getDoc_('settings/main') || {};
    const kids = (settings.members || []).map(m => m && m.id);
    const meName = settings.meName || 'שמעון', herName = settings.herName || 'שירן';
    const tasks = listCol_('tasks');
    const cal = CalendarApp.getDefaultCalendar();
    const from = new Date(Date.now() - 60 * 864e5), to = new Date(Date.now() + 400 * 864e5);
    const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');

    // מה צריך להיות ביומן
    const want = {};
    tasks.forEach(t => {
      if (!t.due || !/^\d{4}-\d\d-\d\d$/.test(t.due) || t.done) return;
      if (kids.indexOf(t.who) >= 0) return;               // מטלות הבנות לא נכנסות ליומן
      if (t.due < Utilities.formatDate(from, TZ, 'yyyy-MM-dd')) return;
      want[t.id] = t;
    });

    // מה כבר ביומן (אירועים שהסקריפט יצר)
    const have = {}, loose = [];
    cal.getEvents(from, to).forEach(e => {
      const id = e.getTag('amsalemId');
      if (id) { if (have[id]) e.deleteEvent(); else have[id] = e; }
      else loose.push(e);
    });

    // אירוע ישן בלי סימון עם אותו שם ואותו יום (למשל מסנכרון קודם) – מאמצים אותו במקום ליצור כפול
    Object.keys(want).forEach(id => {
      if (have[id]) return;
      const t = want[id];
      const m = loose.find(e => e.getTitle().replace(/^.*?: /, '').trim() === String(t.title).trim() && Utilities.formatDate(e.getStartTime(), TZ, 'yyyy-MM-dd') === t.due);
      if (m) { have[id] = m; m.setTag('amsalemId', id); loose.splice(loose.indexOf(m), 1); }
    });

    // מחיקה: בוצע / נמחק / של הבנות
    Object.keys(have).forEach(id => { if (!want[id]) { try { have[id].deleteEvent(); } catch (e) {} } });

    // יצירה / עדכון
    Object.keys(want).forEach(id => {
      const t = want[id];
      const who = t.who === 'me' ? meName : t.who === 'her' ? herName : '';
      const title = (who ? who + ': ' : '') + t.title;
      const rems = remsOf_(t, settings);
      const sig = [title, t.due, t.time || '', rems.join(','), t.place || '', t.note || ''].join('|');
      let e = have[id];
      if (e && e.getTag('amsalemSig') === sig) return;
      if (e) { try { e.deleteEvent(); } catch (x) {} }
      const desc = [t.note || '', MARK + (t.repeat ? ' · משימה חוזרת' : '')].filter(String).join('\n');
      const opt = {description: desc, location: t.place || ''};
      if (t.time && /^\d\d:\d\d$/.test(t.time)) {
        const start = Utilities.parseDate(t.due + ' ' + t.time, TZ, 'yyyy-MM-dd HH:mm');
        e = cal.createEvent(title, start, new Date(start.getTime() + 60 * 6e4), opt);
        e.removeAllReminders();
        rems.slice(0, 5).forEach(m => e.addPopupReminder(m));
      } else {
        e = cal.createAllDayEvent(title, Utilities.parseDate(t.due, TZ, 'yyyy-MM-dd'), opt);
        e.removeAllReminders();
      }
      e.setTag('amsalemId', id);
      e.setTag('amsalemSig', sig);
    });
  } finally {
    lock.releaseLock();
  }
}

function remsOf_(t, settings) {
  if (String(t.remind) === '0') return [];
  const a = String(t.remind || '').split(',').map(Number).filter(n => n > 0 && n <= 40320);
  if (a.length) return a.filter((v, i) => a.indexOf(v) === i).sort((x, y) => y - x);
  return t.time && settings.rem30 !== false ? [30] : [];
}

/* ---- קריאה מהאפליקציה (Firestore) ---- */
function req_(path, q) {
  const r = UrlFetchApp.fetch(BASE + path + '?key=' + API_KEY + (q || ''), {muteHttpExceptions: true});
  if (r.getResponseCode() === 404) return null;
  if (r.getResponseCode() !== 200) throw new Error('קריאה נכשלה ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText());
}
function getDoc_(path) { const j = req_(path); return j && j.fields ? decMap_(j.fields) : null; }
function listCol_(col) {
  const out = []; let tok = '';
  do {
    const j = req_(col, '&pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : '')) || {};
    (j.documents || []).forEach(d => { const o = decMap_(d.fields || {}); o.id = d.name.split('/').pop(); out.push(o); });
    tok = j.nextPageToken || '';
  } while (tok);
  return out;
}
function decMap_(f) { const o = {}; Object.keys(f).forEach(k => o[k] = dec_(f[k])); return o; }
function dec_(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec_);
  if ('mapValue' in v) return decMap_(v.mapValue.fields || {});
  return null;
}
