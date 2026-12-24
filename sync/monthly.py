# סיכום חודשי למייל: python3 monthly.py [YYYY-MM] > summary.html
# ברירת מחדל: החודש שעבר (לפי שעון ישראל). משימות פרטיות לא נכנסות, כי המייל נשלח לשניכם.
import os, re, sys, html, datetime
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync import fs_list, fs_get
IL = ZoneInfo('Asia/Jerusalem')
MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר']
DAYS = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת']
APP = 'https://shimonamsalem1989-droid.github.io/shimonamsalem/'
now = datetime.datetime.now(IL)
if len(sys.argv) > 1 and re.match(r'^\d{4}-\d\d$', sys.argv[1]): y, m = map(int, sys.argv[1].split('-'))
else: pm = now.replace(day=1) - datetime.timedelta(days=1); y, m = pm.year, pm.month
a = datetime.datetime(y, m, 1, tzinfo=IL); z = datetime.datetime(y + (m == 12), m % 12 + 1, 1, tzinfo=IL)
A, Z = a.timestamp() * 1000, z.timestamp() * 1000
st = fs_get('settings/main') or {}
WHO = {'me': st.get('me') or 'שמעון', 'her': st.get('her') or 'שירן'}
kids = {k['id']: k.get('name', '') for k in (st.get('members') or []) if isinstance(k, dict) and k.get('id')}
tasks = [{'id': i, **d} for i, d in fs_list('tasks').items() if not d.get('priv')]
num = lambda x: float(x) if isinstance(x, (int, float)) or (isinstance(x, str) and re.match(r'^\d+(\.\d+)?$', x)) else 0
day = lambda ms: datetime.datetime.fromtimestamp(ms / 1000, IL)
done = [t for t in tasks if t.get('done') and A <= num(t.get('doneAt')) < Z]
adult = [t for t in done if t.get('who') not in kids]; kdone = [t for t in done if t.get('who') in kids]
by = {'me': 0, 'her': 0, 'both': 0}
for t in adult:
    r = t.get('doneBy') or t.get('who'); by[r if r in ('me', 'her') else 'both'] += 1
CATS = [('💰 כסף', r'לשלם|תשלום|חשבון|ביטוח|בנק|ארנונה|מס |משכנתא|כסף'), ('🚗 רכב', r'רכב|אוטו|טסט|מוסך|דלק|צמיג|רישיון'), ('🏥 בריאות', r'רופא|תור ל|קופת חולים|תרופ|בדיק|חיסון'),
        ('👧 בנות', r'בנות|גן |גננת|בית ספר|מורה|אסיפת הורים|חוג|כיתה'), ('🛒 קניות', r'לקנות|קניות|סופר|להזמין|להחזיר|להחליף|חנות|מתנה'), ('🏠 בית', r'לנקות|ניקיון|כביסה|לתקן|תיקון|לסדר|גינה|בית|מזגן')]
cats = {}
for t in adult:
    x = (t.get('title') or '') + ' ' + (t.get('note') or ''); c = next((n for n, rx in CATS if re.search(rx, x)), '📌 אחר'); cats[c] = cats.get(c, 0) + 1
dated = [t for t in adult if t.get('due')]; ontime = sum(1 for t in dated if day(num(t['doneAt'])).date().isoformat() <= t['due'])
dow = [0] * 7
for t in adult: dow[(day(num(t['doneAt'])).weekday() + 1) % 7] += 1
created = sum(1 for t in tasks if t.get('who') not in kids and A <= num(t.get('created')) < Z)
openn = sum(1 for t in tasks if not t.get('done') and t.get('who') not in kids)
moved = sorted([t for t in tasks if t.get('who') not in kids and num(t.get('moved')) >= 2 and (not t.get('done') or A <= num(t.get('doneAt')) < Z)], key=lambda t: -num(t.get('moved')))[:3]
kb = []
for kid, name in kids.items():
    l = [t for t in kdone if t.get('who') == kid]
    if l: kb.append((name, len(l), int(sum(num(t.get('stars')) if num(t.get('stars')) > 1 else 1 for t in l if t.get('kidOk')))))
E = html.escape; n = len(adult)
def bar(label, v, mx, color):
    w = int(100 * v / mx) if mx else 0
    return f'<tr><td style="padding:4px 0;width:70px">{E(label)}</td><td style="padding:4px 8px"><div style="background:#eee;border-radius:6px;height:12px;width:100%"><div style="background:{color};border-radius:6px;height:12px;width:{w}%"></div></div></td><td style="width:30px;font-weight:bold">{v}</td></tr>'
mx = max(1, *by.values())
H = [f'<div dir="rtl" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1b1b1b;line-height:1.6">',
     f'<h2 style="margin:0 0 4px">📊 הסיכום של {MONTHS[m-1]} {y}</h2><p style="margin:0 0 14px;color:#666">אמסלם משימות · סיכום חודשי</p>',
     '<table style="width:100%;border-collapse:separate;border-spacing:8px 0;text-align:center"><tr>' +
     ''.join(f'<td style="border:1px solid #e3d3a8;border-radius:12px;padding:10px"><div style="font-size:26px;font-weight:bold;color:#a07a2c">{v}</div><div style="color:#666;font-size:13px">{l}</div></td>' for v, l in [(n, 'בוצעו'), (f'{round(100*ontime/len(dated))}%' if dated else '–', 'בזמן'), (created, 'נוספו')]) + '</tr></table>']
if n:
    H.append('<h3 style="margin:18px 0 6px">👫 מי עשה</h3><table style="width:100%">' + bar(WHO['me'], by['me'], mx, '#3f7be0') + bar(WHO['her'], by['her'], mx, '#c2459f') + bar('ביחד', by['both'], mx, '#c9a04d') + '</table>')
    lead = sorted([('me', by['me']), ('her', by['her'])], key=lambda x: -x[1])
    if lead[0][1] > lead[1][1]: H.append(f'<p>🏆 {E(WHO[lead[0][0]])} {"סגרה" if lead[0][0] == "her" else "סגר"} הכי הרבה החודש. כל הכבוד!</p>')
    H.append('<h3 style="margin:18px 0 6px">🏷 על מה עבדנו</h3><p style="margin:0">' + ' · '.join(f'{E(c)} {v}' for c, v in sorted(cats.items(), key=lambda x: -x[1])[:4]) + '</p>')
    H.append(f'<p style="margin:8px 0 0">📅 היום הכי פורה: יום {DAYS[dow.index(max(dow))]}</p>')
else: H.append('<p>בחודש הזה לא סומנו משימות כבוצעות.</p>')
if moved: H.append('<h3 style="margin:18px 0 6px">🔁 נדחו הכי הרבה</h3><ul style="margin:0;padding-inline-start:20px">' + ''.join(f'<li>{"✓ " if t.get("done") else ""}{E(t.get("title",""))} · {int(num(t.get("moved")))} דחיות</li>' for t in moved) + '</ul>')
if kb: H.append('<h3 style="margin:18px 0 6px">👧 הבנות</h3><p style="margin:0">' + ' · '.join(f'{E(nm)}: {c} מטלות' + (f' · {s}⭐' if s else '') for nm, c, s in kb) + '</p>')
H.append(f'<p style="margin:18px 0 0">📌 פתוחות עכשיו: {openn} · <a href="{APP}">לפתוח את האפליקציה</a></p><p style="color:#999;font-size:12px;margin-top:18px">מאמסלם משימות ❤️</p></div>')
print(f'SUBJECT: 📊 אמסלם משימות · הסיכום של {MONTHS[m-1]} {y}')
print('\n'.join(H))
