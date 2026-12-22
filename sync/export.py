import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync import fs_list, fs_get
# ברירת מחדל: מה שהמיילים צריכים. עם --all: גיבוי מלא של כל הנתונים (בלי תמונות ומפתחות).
cols = ['tasks', 'dates', 'docs', 'expenses', 'shop']
if '--all' in sys.argv: cols += ['info', 'rewards', 'steps']
out = {c: [{'id': i, **d} for i, d in fs_list(c).items()] for c in cols}
# משימות פרטיות (priv) לא נכנסות למיילים. עם --for her / --for me נשארות רק המשימות הפרטיות של אותו אדם. הגיבוי המלא (--all) שומר הכל.
if '--all' not in sys.argv:
    me = sys.argv[sys.argv.index('--for') + 1] if '--for' in sys.argv[:-1] else ''
    out['tasks'] = [t for t in out['tasks'] if not t.get('priv') or (me and (t.get('by') or 'me') == me)]
for p in ['settings/main', 'menu/current', 'prices/all']: out[p.replace('/', '_')] = fs_get(p) or {}
json.dump(out, sys.stdout, ensure_ascii=False, indent=1 if '--all' in sys.argv else None)
