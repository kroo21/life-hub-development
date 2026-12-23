-- Additive only. Populate only after a verified initial import.
CREATE TABLE IF NOT EXISTS lh_sync_revisions (
 profile_id TEXT PRIMARY KEY CHECK(profile_id IN ('fresh','populated')),
 source_revision INTEGER NOT NULL CHECK(source_revision >= 1)
);
