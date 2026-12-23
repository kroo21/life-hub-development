-- Additive SQLite/D1 integrity guard. Apply only after auditing existing relations.
-- Prevent creating or changing relations whose endpoints belong to different profiles.
CREATE TRIGGER IF NOT EXISTS lh_relation_profile_guard_insert
BEFORE INSERT ON lh_relations
WHEN (SELECT d.profile_id FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=NEW.source_record_id)
  IS NOT (SELECT d.profile_id FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=NEW.target_record_id)
BEGIN SELECT RAISE(ABORT, 'cross-profile relation'); END;
CREATE TRIGGER IF NOT EXISTS lh_relation_profile_guard_update
BEFORE UPDATE OF source_record_id,target_record_id ON lh_relations
WHEN (SELECT d.profile_id FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=NEW.source_record_id)
  IS NOT (SELECT d.profile_id FROM lh_records r JOIN lh_databases d ON d.id=r.database_id WHERE r.id=NEW.target_record_id)
BEGIN SELECT RAISE(ABORT, 'cross-profile relation'); END;
