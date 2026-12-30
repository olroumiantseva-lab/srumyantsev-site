import re, json, pathlib, hashlib, sqlite3
root=pathlib.Path(__file__).resolve().parents[1]
con=sqlite3.connect(':memory:'); con.executescript((root/'schema.sql').read_text())
tables=['products','runs','orders','subscriptions','free_trials','telegram_trials','telegram_sessions']
schema={t:{r[1]:('Int64' if r[2]=='INTEGER' else 'Utf8') for r in con.execute(f'PRAGMA table_info({t})')} for t in tables}
pk={'products':['id'],'runs':['id'],'orders':['id'],'subscriptions':['id'],'free_trials':['email','kind'],'telegram_trials':['telegram_user_id'],'telegram_sessions':['telegram_user_id']}
defs={'runs':{'has_images':'0','upsell_paid':'0','created_at':'$now'},'orders':{'created_at':'$now'},'subscriptions':{'starts_at':'$now'},'free_trials':{'created_at':'$now'},'telegram_trials':{'created_at':'$now'},'telegram_sessions':{'updated_at':'$now'}}
for t,cols in schema.items():
 pass
ddl=[]
for t,cols in schema.items():
 ddl.append('CREATE TABLE IF NOT EXISTS '+t+' (\n  '+',\n  '.join(f'{c} {ty}'+(' NOT NULL' if c in pk[t] else '') for c,ty in cols.items())+',\n  PRIMARY KEY ('+', '.join(pk[t])+')\n);')
seed=con.execute('SELECT * FROM products').fetchall()
def literal(v):
 if v is None:return 'NULL'
 if isinstance(v,int):return str(v)+'l'
 return json.dumps(v,ensure_ascii=False)+'u'
ddl.append('UPSERT INTO products ('+', '.join(schema['products'])+') VALUES\n'+',\n'.join('('+', '.join(map(literal,row))+')' for row in seed)+';')
(root/'ydb/schema.yql').write_text('\n\n'.join(ddl)+'\n')
def norm(q):return ' '.join(q.split())
queries=set()
for f in (root/'src').glob('*.ts'):
 for m in re.finditer(r'env\.DB\.prepare\(\s*([`"])((?:(?!\1).)*?)\1',f.read_text(),re.S):
  s=norm(m[2])
  if '${isPaidAccess' in s:
   for v in ["datetime('now')","NULL"]:queries.add(s.replace('${isPaidAccess ? "datetime(\'now\')" : "NULL"}',v))
  else: queries.add(s)
# Explicit mapping for mutations outside original per-statement adapter.
queries.update(["INSERT INTO subscriptions (id, order_id, product_id, email, access_code, status, expires_at) VALUES (?, ?, ?, ?, ?, 'active', datetime('now', ' + ' || ? || ' days'))".replace("' + '", "'+'"), "UPDATE runs SET upsell_paid = 1 WHERE id = ?", "UPDATE orders SET status = 'succeeded', access_code = ?, paid_at = datetime('now') WHERE id = ?", "SELECT id FROM free_trials WHERE email = ? AND kind = ? LIMIT 1", "SELECT COUNT(*) AS cnt FROM free_trials WHERE ip_hash = ? AND created_at > datetime('now', '-24 hours')", "INSERT INTO free_trials (email, kind, run_id, ip_hash) VALUES (?, ?, ?, ?)", "UPDATE runs SET status = 'paid', paid_at = COALESCE(paid_at, datetime('now')) WHERE id = ?", "SELECT * FROM orders WHERE id = ?", "SELECT id FROM subscriptions WHERE access_code = ? LIMIT 1", "SELECT id FROM telegram_sessions WHERE telegram_user_id = ?", "SELECT telegram_user_id FROM telegram_trials WHERE telegram_user_id = ?", "SELECT id FROM runs WHERE id = ? AND client_token = ?", "SELECT id FROM free_trials WHERE email = ? AND kind = ?"])
# no such id field: ignore guards by actual primary key 
queries.discard("SELECT id FROM telegram_sessions WHERE telegram_user_id = ?")
queries.add("SELECT telegram_user_id FROM telegram_sessions WHERE telegram_user_id = ?")
out={}
for sql in sorted(queries):
 t=re.search(r'(?:FROM|INTO|UPDATE) (\w+)',sql)[1]
 params=[]; auto=[]; guard=None
 def bind(c):
  c=c.split('.')[-1]
  assert c in schema[t],(sql,c)
  i=len(params);params.append(schema[t][c]+('?' if c in ['run_id','tg_chat_id','access_code'] and sql.startswith(('INSERT','UPDATE')) else ''));return '$p'+str(i)
 if sql.startswith('INSERT'):
  m=re.fullmatch(r'INSERT (OR IGNORE )?INTO (\w+) \((.+?)\) VALUES \((.+)\)',sql)
  assert m,sql
  cols=m[3].split(', ');values=m[4].replace("datetime('now', '+' || ? || ' days')","__EXP__").split(', ')
  assert len(cols)==len(values),(cols,values)
  for i,(c,v) in enumerate(zip(cols,values)):
   if v=='?':values[i]=bind(c)
   elif v=='__EXP__':
    n=len(params);params.append('Int64');auto.append(['expiry',n]);values[i]='$expiry'
   elif v=="datetime('now')":values[i]='$now'
  if t in ['orders','free_trials']:cols.append('id');values.append('$newid');auto.append(['newid'])
  for c,v in defs.get(t,{}).items():
   if c not in cols:cols.append(c);values.append(v)
  if m[1]:guard=t
  q='INSERT INTO '+t+' ('+', '.join(cols)+') VALUES ('+', '.join(values)+')'
 else:
  # identify column on left of placeholders, including COALESCE
  q=sql.replace("datetime('now', '-24 hours')",'$yesterday').replace("datetime('now')",'$now')
  def replace(m):return m[1]+bind(m[2] or m[3])
  q=re.sub(r'((\w+(?:\.\w+)?)\s*=\s*|COALESCE\((\w+),\s*)\?',replace,q)
  assert '?' not in q,(sql,q)
 # Utf8 literals and 64bit integer constants, not query syntax
 q=re.sub(r"'([^']*)'",lambda m:json.dumps(m[1])+'u',q)
 if q.startswith('SELECT o.'):
  a,b=q.split(' FROM ',1);q=re.sub(r'([op]\.(\w+))',r'\1 AS \2',a)+' FROM '+b
 q=re.sub(r'(?<=\s)([014])(?=\s|,|\)|$)',r'\1l',q) if not q.startswith('SELECT') else q
 # use Int64-compatible literal comparisons via inferred types; LIMIT numeric constant unaffected
 aid=hashlib.sha256(sql.encode()).hexdigest()[:20]
 out[sql]={'id':aid,'query':q+';','types':params,'auto':auto,'guard':guard,'select':sql.startswith('SELECT')}
(root/'ydb/operations.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(f'{len(queries)} unique statements; {len(tables)} tables')
