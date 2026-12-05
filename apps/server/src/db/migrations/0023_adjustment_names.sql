-- @file   apps/server/src/db/migrations/0023_adjustment_names.sql
-- @brief  A board adjustment stays when an account it names is deleted, without that name.
--
-- Responsibility: `leaderboard_adjustments.account_id` may be empty and is emptied with the
--                 account (it was removed with it, which the append-only trigger refused, so
--                 such a deletion failed; `actor_account_id` failed the same way). The table's
--                 trigger lets one change through: taking off the name of an account that no
--                 longer exists, every other column as it was. Everything else, and every
--                 removal of a row, is refused as before.
-- Spec:           docs/spec/06-data-model-api-realtime.md §2.6; DECISIONS O171

ALTER TABLE smg.leaderboard_adjustments ALTER COLUMN account_id DROP NOT NULL;
ALTER TABLE smg.leaderboard_adjustments
    DROP CONSTRAINT leaderboard_adjustments_account_id_fkey,
    ADD CONSTRAINT leaderboard_adjustments_account_id_fkey
        FOREIGN KEY (account_id) REFERENCES smg.accounts (id) ON DELETE SET NULL;

CREATE FUNCTION smg.reject_adjustment_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    -- Only the foreign keys' own ON DELETE SET NULL passes: their account is gone by then.
    IF TG_OP = 'UPDATE'
       AND to_jsonb(NEW) - 'account_id' - 'actor_account_id'
           = to_jsonb(OLD) - 'account_id' - 'actor_account_id'
       AND (NEW.account_id, NEW.actor_account_id)
           IS DISTINCT FROM (OLD.account_id, OLD.actor_account_id)
       AND (NEW.account_id IS NOT DISTINCT FROM OLD.account_id
            OR (NEW.account_id IS NULL
                AND NOT EXISTS (SELECT 1 FROM smg.accounts WHERE id = OLD.account_id)))
       AND (NEW.actor_account_id IS NOT DISTINCT FROM OLD.actor_account_id
            OR (NEW.actor_account_id IS NULL
                AND NOT EXISTS (SELECT 1 FROM smg.accounts WHERE id = OLD.actor_account_id)))
    THEN
        RETURN NEW;
    END IF;
    RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$;

CREATE OR REPLACE TRIGGER leaderboard_adjustments_append_only
    BEFORE UPDATE OR DELETE ON smg.leaderboard_adjustments
    FOR EACH ROW EXECUTE FUNCTION smg.reject_adjustment_change();
