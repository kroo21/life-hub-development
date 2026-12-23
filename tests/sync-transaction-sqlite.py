import sqlite3
from pathlib import Path

c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
c.execute('CREATE TABLE lifehub_state(id TEXT PRIMARY KEY,state_json TEXT NOT NULL,revision INTEGER NOT NULL)')
for name in ('0001_database_foundation.sql','0002_database_profile_isolation.sql','0003_database_sync_revisions.sql'):
 c.executescript(Path('migrations',name).read_text())
c.execute("INSERT INTO lifehub_state VALUES ('fresh','{}',6)")
c.execute("INSERT INTO lh_sync_revisions VALUES ('fresh',5)")
c.commit()

def batch(previous,next_revision,expected_json,fail=False):
 try:
  with c:
   c.execute('BEGIN')
   c.execute('CREATE TABLE lh_sync_guard(ok INTEGER NOT NULL CHECK(ok=1))')
   c.execute('INSERT INTO lh_sync_guard(ok) SELECT CASE WHEN EXISTS(SELECT 1 FROM lh_sync_revisions WHERE profile_id=? AND source_revision=?) AND EXISTS(SELECT 1 FROM lifehub_state WHERE id=? AND revision=? AND state_json=?) THEN 1 ELSE 0 END',('fresh',previous,'fresh',next_revision,expected_json))
   c.execute("INSERT INTO lh_databases(id,name,created_at,updated_at,profile_id) VALUES ('test','Test','now','now','fresh')")
   if fail: c.execute('INSERT INTO lh_records(id,database_id,title,created_at,updated_at) VALUES (?,?,?,?,?)',('bad','missing','Bad','now','now'))
   c.execute('UPDATE lh_sync_revisions SET source_revision=? WHERE profile_id=? AND source_revision=?',(next_revision,'fresh',previous))
   c.execute('DROP TABLE lh_sync_guard')
 except sqlite3.Error:
  return False
 return True

def unchanged():
 assert c.execute('SELECT COUNT(*) FROM lh_databases').fetchone()[0]==0
 assert c.execute("SELECT source_revision FROM lh_sync_revisions WHERE profile_id='fresh'").fetchone()[0]==5
 assert c.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='lh_sync_guard'").fetchone()[0]==0

assert not batch(4,6,'{}');unchanged() # stale imported revision
assert not batch(5,6,'{ }');unchanged() # changed JSON, same revision
assert not batch(5,7,'{}');unchanged() # unexpected source revision
assert not batch(5,6,'{}',True);unchanged() # later SQL failure rolls back prior writes
assert batch(5,6,'{}')
assert c.execute("SELECT source_revision FROM lh_sync_revisions WHERE profile_id='fresh'").fetchone()[0]==6
assert c.execute('SELECT COUNT(*) FROM lh_databases').fetchone()[0]==1
print('PASS: stale revision, source snapshot mismatch, failed SQL rollback, successful sync guard')
