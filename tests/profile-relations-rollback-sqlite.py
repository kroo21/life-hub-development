import sqlite3
from pathlib import Path

c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
for n in ('0001_database_foundation.sql','0002_database_profile_isolation.sql','0003_database_sync_revisions.sql','0004_relation_profile_guards.sql'):
 c.executescript(Path('migrations',n).read_text())
for profile in ('fresh','populated'):
 c.execute('INSERT INTO lh_databases(id,space_id,name,created_at,updated_at,profile_id) VALUES (?,?,?,?,?,?)',(profile,None,'Tasks','now','now',profile))
for rid,profile in [('a','fresh'),('b','fresh'),('c','populated')]:
 c.execute('INSERT INTO lh_records(id,database_id,title,created_at,updated_at) VALUES (?,?,?,?,?)',(rid,profile,rid,'now','now'))
c.execute("INSERT INTO lh_relations(id,source_record_id,target_record_id,created_at) VALUES ('ok','a','b','now')")
c.commit()
def rejected(fn):
 try: fn()
 except sqlite3.IntegrityError: c.rollback()
 else: raise AssertionError('Expected database integrity rejection')
rejected(lambda:c.execute("INSERT INTO lh_relations(id,source_record_id,target_record_id,created_at) VALUES ('bad','a','c','now')"))
rejected(lambda:c.execute("UPDATE lh_relations SET target_record_id='c' WHERE id='ok'"))
rejected(lambda:c.execute("UPDATE lh_records SET database_id='populated' WHERE id='a'"))
rejected(lambda:c.execute("UPDATE lh_databases SET profile_id='populated' WHERE id='fresh'"))
assert c.execute('SELECT COUNT(*) FROM lh_relations').fetchone()[0]==1
assert c.execute("SELECT database_id FROM lh_records WHERE id='a'").fetchone()[0]=='fresh'
assert c.execute('PRAGMA foreign_key_check').fetchall()==[]
# A failing statement in a transaction must roll back earlier successful writes.
try:
 with c:
  c.execute("INSERT INTO lh_records(id,database_id,title,created_at,updated_at) VALUES ('temporary','fresh','Temporary','now','now')")
  c.execute("INSERT INTO lh_relations(id,source_record_id,target_record_id,created_at) VALUES ('bad2','temporary','c','now')")
except sqlite3.IntegrityError: pass
else: raise AssertionError('Expected failed atomic transaction')
assert c.execute("SELECT COUNT(*) FROM lh_records WHERE id='temporary'").fetchone()[0]==0
assert c.execute("SELECT COUNT(*) FROM lh_relations WHERE id='bad2'").fetchone()[0]==0
print('PASS: relation insert/update, record move, profile change rejected; transaction rolled back')
