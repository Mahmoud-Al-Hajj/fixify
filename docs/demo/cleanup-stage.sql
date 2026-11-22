-- Removes everything seed-stage.sql created, plus every job a rehearsal made
-- with a stage account (as customer or provider). Touches only users whose
-- id starts 00000000-0000-4000-9000- and the rows hanging off them; Rana,
-- Elie and the Maestro data stay. Run in Workbench against `fixify` (or
-- `fixify_verify`) with Ctrl+Shift+Enter. Files a rehearsal uploaded stay in
-- the server's uploads/ (harmless, unreferenced).

SET @stage = '00000000-0000-4000-9000-%';
SET @safe_updates = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

START TRANSACTION;

-- Reviews block their request (no cascade), so they go first.
DELETE rv FROM reviews rv
JOIN requests r ON r.id = rv.request_id
WHERE r.customer_id LIKE @stage OR r.provider_id LIKE @stage;

-- Cascades to request_items, visits, job_events (and their
-- notification_reads) and request_photos.
DELETE FROM requests WHERE customer_id LIKE @stage OR provider_id LIKE @stage;

-- Cascades to intake_messages and intake_photos.
DELETE FROM intake_sessions WHERE customer_id LIKE @stage;

-- Cascades to providers, provider_categories, provider_availability and
-- notification_reads.
DELETE FROM users WHERE id LIKE @stage;

COMMIT;

SET SQL_SAFE_UPDATES = @safe_updates;
