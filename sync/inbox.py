# הצעות למשימות (מהמייל/משיחות) לאפליקציה. האפליקציה מציגה אותן לשמעון לאישור.
#   python3 inbox.py known                 -> מדפיס JSON של כל המזהים שכבר הוצעו (כולל שנדחו)
#   python3 inbox.py put <file.json>       -> מוסיף הצעות חדשות בלבד; לא דורס הצעה קיימת
# קוד המשפחה במשתנה FAMILY_CODE.
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync import fs_list, fs_get, fs_put
if sys.argv[1:2] == ['known']:
    print(json.dumps(sorted(fs_list('inbox')))); sys.exit()
if sys.argv[1:2] != ['put'] or len(sys.argv) < 3: sys.exit('usage: inbox.py known | put <file.json>')
rows, n = json.load(open(sys.argv[2], encoding='utf-8')), 0
for r in rows:
    i = re.sub(r'[^A-Za-z0-9_-]', '', str(r.get('id', '')))[:120]
    if not i or not str(r.get('title', '')).strip() or fs_get('inbox/' + i) is not None: continue
    d = {'title': str(r['title']).strip()[:200], 'src': 'call' if r.get('src') == 'call' else 'mail', 'from': str(r.get('from', ''))[:80],
         'due': r.get('due', '') if re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(r.get('due', ''))) else '',
         'time': r.get('time', '') if re.fullmatch(r'\d{1,2}:\d{2}', str(r.get('time', ''))) else '',
         'who': r.get('who') if r.get('who') in ('me', 'her', 'both') else 'me', 'note': str(r.get('note', ''))[:300],
         'why': str(r.get('why', ''))[:140], 'star': bool(r.get('star')), 'st': 'new', 'at': int(time.time() * 1000)}
    fs_put('inbox/' + i, d); n += 1
print('added', n)
