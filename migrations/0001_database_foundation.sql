-- Life Hub relational foundation v1. Additive only: existing lifehub_state remains authoritative.
-- Apply explicitly after snapshot/backup and verification; never auto-run at Worker startup.
CREATE TABLE IF NOT EXISTS lh_databases (
 id TEXT PRIMARY KEY, space_id TEXT, name TEXT NOT NULL, description TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lh_databases_space ON lh_databases(space_id);
CREATE TABLE IF NOT EXISTS lh_properties (
 id TEXT PRIMARY KEY, database_id TEXT NOT NULL REFERENCES lh_databases(id) ON DELETE CASCADE,
 name TEXT NOT NULL, type TEXT NOT NULL CHECK(type IN ('text','number','checkbox','date','select','multi_select','url','email','relation')),
 required INTEGER NOT NULL DEFAULT 0 CHECK(required IN (0,1)), config_json TEXT NOT NULL DEFAULT '{}',
 position INTEGER NOT NULL DEFAULT 0, UNIQUE(database_id,name)
);
CREATE INDEX IF NOT EXISTS idx_lh_properties_db ON lh_properties(database_id,position);
CREATE TABLE IF NOT EXISTS lh_records (
 id TEXT PRIMARY KEY, database_id TEXT NOT NULL REFERENCES lh_databases(id) ON DELETE RESTRICT,
 title TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, archived_at TEXT,
 legacy_source TEXT, legacy_id TEXT, UNIQUE(legacy_source,legacy_id)
);
CREATE INDEX IF NOT EXISTS idx_lh_records_db ON lh_records(database_id,archived_at,updated_at);
CREATE TABLE IF NOT EXISTS lh_property_values (
 record_id TEXT NOT NULL REFERENCES lh_records(id) ON DELETE CASCADE,
 property_id TEXT NOT NULL REFERENCES lh_properties(id) ON DELETE CASCADE,
 value_json TEXT NOT NULL, PRIMARY KEY(record_id,property_id)
);
CREATE TABLE IF NOT EXISTS lh_relations (
 id TEXT PRIMARY KEY, source_record_id TEXT NOT NULL REFERENCES lh_records(id) ON DELETE CASCADE,
 target_record_id TEXT NOT NULL REFERENCES lh_records(id) ON DELETE CASCADE,
 property_id TEXT REFERENCES lh_properties(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL, CHECK(source_record_id <> target_record_id),
 UNIQUE(source_record_id,target_record_id,property_id)
);
CREATE INDEX IF NOT EXISTS idx_lh_relations_target ON lh_relations(target_record_id);
CREATE TABLE IF NOT EXISTS lh_views (
 id TEXT PRIMARY KEY, database_id TEXT NOT NULL REFERENCES lh_databases(id) ON DELETE CASCADE,
 name TEXT NOT NULL, type TEXT NOT NULL CHECK(type IN ('table','board','calendar','list','gallery')),
 config_json TEXT NOT NULL DEFAULT '{}', position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_lh_views_db ON lh_views(database_id,position);
CREATE TABLE IF NOT EXISTS lh_legacy_links (
 source_kind TEXT NOT NULL, source_id TEXT NOT NULL,
 record_id TEXT NOT NULL UNIQUE REFERENCES lh_records(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL, PRIMARY KEY(source_kind,source_id)
);
