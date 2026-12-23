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
CREATE TRIGGER IF NOT EXISTS lh_record_move_profile_guard
BEFORE UPDATE OF database_id ON lh_records
WHEN EXISTS (
 SELECT 1 FROM lh_relations rel JOIN lh_records other ON other.id=CASE WHEN rel.source_record_id=OLD.id THEN rel.target_record_id ELSE rel.source_record_id END
 JOIN lh_databases other_db ON other_db.id=other.database_id
 JOIN lh_databases new_db ON new_db.id=NEW.database_id
 WHERE (rel.source_record_id=OLD.id OR rel.target_record_id=OLD.id) AND other_db.profile_id<>new_db.profile_id
)
BEGIN SELECT RAISE(ABORT, 'cross-profile record move'); END;
CREATE TRIGGER IF NOT EXISTS lh_database_profile_change_guard
BEFORE UPDATE OF profile_id ON lh_databases
WHEN OLD.profile_id<>NEW.profile_id AND EXISTS (SELECT 1 FROM lh_records WHERE database_id=OLD.id)
BEGIN SELECT RAISE(ABORT, 'profile change with records'); END;
