# סנכרון בין הדף ב-Claude לבין האפליקציה (Firebase). רץ פעם בשעה דרך משימה מתוזמנת.
# השוואה תלת-כיוונית: מה השתנה בכל צד מאז הסנכרון הקודם. אם שני הצדדים שינו אותו פריט, האפליקציה גוברת.
#   python3 sync.py plan <תיקיית_הייצוא_מהדף> <תיקיית_עבודה>   (קוד המשפחה במשתנה FAMILY_CODE)
#   python3 sync.py commit <תיקיית_עבודה>                       (רק אחרי שהכתיבה לדף הצליחה)
import json, os, sys, glob, hashlib, urllib.request, urllib.error

KEY = 'AIzaSyAq01M6BqUYc-p_8G6anUZ-xOoZgNNysPQ'
CODE = os.environ.get('FAMILY_CODE', '').strip()
if len(CODE) < 24: sys.exit('FAMILY_CODE חסר')
BASE = 'https://firestore.googleapis.com/v1/projects/amsalem-tasks/databases/(default)/documents/families/' + CODE + '/'
COLS = ['tasks', 'shop', 'expenses', 'info', 'dates', 'docs', 'rewards', 'steps']
SINGLE = ['settings/main', 'menu/current', 'prices/all']
FS_ONLY_SETTINGS = set()  # שדות שנשארים רק באפליקציה

def val(v):
    if v is None: return {'nullValue': None}
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, int): return {'integerValue': str(v)}
    if isinstance(v, float): return {'integerValue': str(int(v))} if v.is_integer() else {'doubleValue': v}
    if isinstance(v, str): return {'stringValue': v}
    if isinstance(v, list): return {'arrayValue': {'values': [val(x) for x in v]}}
    if isinstance(v, dict): return {'mapValue': {'fields': {k: val(x) for k, x in v.items()}}}
    return {'stringValue': str(v)}
def unval(x):
    k, v = next(iter(x.items()))
    if k == 'mapValue': return {a: unval(b) for a, b in v.get('fields', {}).items()}
    if k == 'arrayValue': return [unval(i) for i in v.get('values', [])]
    if k == 'integerValue': return int(v)
    if k == 'nullValue': return None
    return v
def req(path, method='GET', body=None, q=''):
    r = urllib.request.Request(BASE + path + '?key=' + KEY + q, method=method, data=json.dumps(body).encode() if body is not None else None, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(r) as resp: return json.loads(resp.read() or b'{}')
    except urllib.error.HTTPError as e:
        if e.code == 404: return None
        raise
def fs_list(col):
    out, tok = {}, ''
    while True:
        j = req(col, q='&pageSize=300' + ('&pageToken=' + tok if tok else '')) or {}
        for d in j.get('documents', []): out[d['name'].split('/')[-1]] = {a: unval(b) for a, b in d.get('fields', {}).items()}
        tok = j.get('nextPageToken', '')
        if not tok: return out
def fs_get(path):
    j = req(path); return None if j is None else {a: unval(b) for a, b in j.get('fields', {}).items()}
def fs_put(path, d): req(path, 'PATCH', {'fields': {k: val(x) for k, x in d.items()}})
def fs_del(path): req(path, 'DELETE')

def norm(x):
    if isinstance(x, float) and x.is_integer(): return int(x)
    if isinstance(x, list): return [norm(i) for i in x]
    if isinstance(x, dict): return {k: norm(v) for k, v in sorted(x.items())}
    return x
def h(d): return None if d is None else hashlib.sha1(json.dumps(norm({k: v for k, v in d.items() if not k.startswith('cal')}), ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]
def unwrap(d): return d['data'] if isinstance(d, dict) and set(d) <= {'data', 'version', 'id', 'doc_id'} and isinstance(d.get('data'), dict) else d

def plan(dump, work):
    os.makedirs(work + '/docs', exist_ok=True)
    A, F = {}, {}
    for col in COLS:
        for f in glob.glob(f'{dump}/{col}/*.json'): A[col + '/' + os.path.basename(f)[:-5]] = unwrap(json.load(open(f)))
        for i, d in fs_list(col).items(): F[col + '/' + i] = d
    for p in SINGLE:
        f = f'{dump}/{p}.json'
        if os.path.exists(f): A[p] = unwrap(json.load(open(f)))
        d = fs_get(p)
        if d is not None: F[p] = d
    S = (fs_get('meta/syncstate') or {}).get('h') or {}
    S = {k.replace('|', '/'): v for k, v in S.items()}
    aw, log, newS = [], [], {}
    for k in sorted(set(A) | set(F) | set(S)):
        a, f, s = A.get(k), F.get(k), S.get(k)
        ha, hf = h(a), h(f)
        col, doc = k.rsplit('/', 1)
        if col == 'tasks' and isinstance(f, dict) and f.get('priv'):   # משימה פרטית: לא מגיעה לדף, והאפליקציה לא נוגעת בה
            if a is not None: aw.append({'op': 'delete', 'collection': col, 'doc_id': doc, 'exists': True}); log.append('דף ✗ ' + k + ' (פרטית)')
            continue
        if ha == hf: res = a
        elif hf == s: res = a                    # רק הדף השתנה
        elif ha == s: res = f                    # רק האפליקציה השתנתה
        else: res = f if f is not None else a    # שניהם השתנו: האפליקציה גוברת
        if res is not None and a is not None and res is not a: res = {**{x: y for x, y in res.items() if not x.startswith('cal')}, **{x: y for x, y in a.items() if x.startswith('cal')}}  # שדות היומן שייכים לדף
        if h(res) != hf or (res is not None and f is not None and res is a and any(x.startswith('cal') and f.get(x) != y for x, y in a.items())):
            if res is None: fs_del(k); log.append('אפליקציה ✗ ' + k)
            else: fs_put(k, res); log.append('אפליקציה ← ' + k)
        if h(res) != ha or (res is not None and a is not None and res is not a and any(x.startswith('cal') and a.get(x) != y for x, y in res.items())):
            if res is None: aw.append({'op': 'delete', 'collection': col, 'doc_id': doc, 'exists': a is not None})
            else:
                fp = f'{work}/docs/{col}__{doc}.json'; json.dump(res, open(fp, 'w'), ensure_ascii=False)
                aw.append({'op': 'set', 'collection': col, 'doc_id': doc, 'file_path': os.path.abspath(fp), 'exists': a is not None})
            log.append('דף ← ' + k + (' (מחיקה)' if res is None else ''))
        if res is not None: newS[k.replace('/', '|')] = h(res)
    json.dump(aw, open(work + '/artifact_writes.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(newS, open(work + '/state.json', 'w'))
    print('\n'.join(log) or 'אין שינויים')
    print(f'לכתוב לדף: {len(aw)} · קבצים: {work}/artifact_writes.json')

def commit(work):
    fs_put('meta/syncstate', {'h': json.load(open(work + '/state.json')), 'at': int(__import__('time').time() * 1000)})
    print('נשמר מצב הסנכרון')

if __name__ == '__main__':
    if sys.argv[1] == 'plan': plan(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == 'commit': commit(sys.argv[2])
