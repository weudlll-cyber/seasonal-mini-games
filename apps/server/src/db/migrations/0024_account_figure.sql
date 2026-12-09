-- @file   apps/server/src/db/migrations/0024_account_figure.sql
-- @brief  The player figure a website member chose (kit K153, DECISIONS O212 K2).
--
-- Responsibility: smg.accounts keeps the figure code the website sent at the last sign-in
--                 (X-Acting-User-Figure, kept only when the kit's `parseFigure` accepts it:
--                 lower-case letters and digits); null without one (a standalone account, a
--                 member without a figure), when every view draws the account's random figure.
-- Spec:           docs/spec/07-integration.md §7; docs/spec/06-data-model-api-realtime.md §1

ALTER TABLE smg.accounts
    ADD COLUMN figure text CHECK (figure ~ '^[0-9a-z]{1,64}$');
