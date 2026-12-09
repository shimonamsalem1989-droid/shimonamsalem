# מייצא את נתוני האפליקציה (Firebase) לקובץ JSON אחד, לשימוש המיילים האוטומטיים.
#   FAMILY_CODE=... python3 export.py > data.json
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sync import fs_list, fs_get
out = {c: [{'id': i, **d} for i, d in fs_list(c).items()] for c in ['tasks', 'dates', 'docs', 'expenses', 'shop']}
for p in ['settings/main', 'menu/current', 'prices/all']: out[p.replace('/', '_')] = fs_get(p) or {}
json.dump(out, sys.stdout, ensure_ascii=False)
