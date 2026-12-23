-- Sandbox profile isolation. Apply AFTER 0001 and before exposing relational reads.
-- Existing v1 tables contain no imported records; verify zero rows before applying.
ALTER TABLE lh_databases ADD COLUMN profile_id TEXT NOT NULL DEFAULT 'fresh' CHECK(profile_id IN ('fresh','populated'));
CREATE INDEX IF NOT EXISTS idx_lh_databases_profile_space ON lh_databases(profile_id,space_id);
-- Every read must filter via lh_databases.profile_id, including joined records/views.
-- Relations must be validated against both endpoint records' database profile on writes.
