-- Resets the two DEMO_FLOW.md accounts between rehearsals: removes every job,
-- review and intake session they have, and keeps the accounts, Karim's
-- provider profile, trades, rates and working hours. Touches only
-- nour@demo.fixify and karim.mansour@demo.fixify. Rana, Elie, the stage data
-- and the Maestro data stay. Run in Workbench against `fixify` with
-- Ctrl+Shift+Enter. If a statement fails, run ROLLBACK before anything else.
--
-- Not reset: Karim's "Accepting new jobs" switch and working hours (check them
-- after a rehearsal that touched step 2.9), and Nour's district (kept on the
-- phone, not in the database). Files a rehearsal uploaded stay in the
-- server's uploads/ (harmless, unreferenced).

SET @safe_updates = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

SET @nour  = (SELECT id FROM users WHERE email = 'nour@demo.fixify');
SET @karim = (SELECT id FROM users WHERE email = 'karim.mansour@demo.fixify');

-- Both must exist, or the DELETEs below would match NULL and do nothing; check
-- before running. Expect two rows.
SELECT id, full_name, email FROM users
WHERE email IN ('nour@demo.fixify', 'karim.mansour@demo.fixify');

START TRANSACTION;

-- Reviews block their request (no cascade), so they go first.
DELETE rv FROM reviews rv
JOIN requests r ON r.id = rv.request_id
WHERE r.customer_id IN (@nour, @karim) OR r.provider_id IN (@nour, @karim);

-- Cascades to request_items, visits, job_events (and their
-- notification_reads) and request_photos. Before intake_sessions: a request
-- references its session with no cascade.
DELETE FROM requests
WHERE customer_id IN (@nour, @karim) OR provider_id IN (@nour, @karim);

-- Cascades to intake_messages and intake_photos.
DELETE FROM intake_sessions WHERE customer_id IN (@nour, @karim);

COMMIT;

-- Verify: every count should be 0.
SELECT
  (SELECT COUNT(*) FROM requests
    WHERE customer_id IN (@nour, @karim) OR provider_id IN (@nour, @karim)) AS requests_left,
  (SELECT COUNT(*) FROM intake_sessions WHERE customer_id IN (@nour, @karim)) AS sessions_left;

SET SQL_SAFE_UPDATES = @safe_updates;
