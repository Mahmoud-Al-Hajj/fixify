-- Stage data for the live demo (docs/demo/demo-script.md). Idempotent: it
-- first removes everything a previous run or rehearsal left (the same
-- statements as cleanup-stage.sql), then inserts. Run it in Workbench against
-- `fixify` with Ctrl+Shift+Enter on the morning of the demo: every date is
-- relative to CURDATE(), and the server's MySQL runs on Beirut time. If a
-- statement fails, run ROLLBACK before anything else.
--
-- Accounts (password Demo1234! for all; the hash is scripts/seed-demo.sql's,
-- bcrypt cost 12 like the server's BCRYPT_ROUNDS):
--   customer  nour@stage.fixify     Nour Khalil
--   provider  georges@stage.fixify  Georges Abi Nader (Plumber, Beirut)
-- Four more Beirut plumbers and five past customers give the Plumber list
-- ratings and reviews. Nour and Georges share one job in progress: two
-- visits (the first moved by a day, done; the second booked), and a revised
-- price with its reason waiting for Nour.

SET @stage = '00000000-0000-4000-9000-%';
SET @safe_updates = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

START TRANSACTION;

-- Clean slate (cleanup-stage.sql).
DELETE rv FROM reviews rv
JOIN requests r ON r.id = rv.request_id
WHERE r.customer_id LIKE @stage OR r.provider_id LIKE @stage;
DELETE FROM requests WHERE customer_id LIKE @stage OR provider_id LIKE @stage;
DELETE FROM intake_sessions WHERE customer_id LIKE @stage;
DELETE FROM users WHERE id LIKE @stage;

SET @pw = '$2b$12$wIw9zj40VI/ybF4/h6eDNupeMBvZClg4969GiPFG.jDB9C8wwsypy';
SET @d = CURDATE();
SET @plumber = (SELECT id FROM categories WHERE name = 'Plumber');

SET @nour    = '00000000-0000-4000-9000-000000000001';
SET @georges = '00000000-0000-4000-9000-000000000101';
SET @joseph  = '00000000-0000-4000-9000-000000000102';
SET @ali     = '00000000-0000-4000-9000-000000000103';
SET @nadim   = '00000000-0000-4000-9000-000000000104';
SET @hussein = '00000000-0000-4000-9000-000000000105';
SET @rima    = '00000000-0000-4000-9000-000000000201';
SET @fadi    = '00000000-0000-4000-9000-000000000202';
SET @layla   = '00000000-0000-4000-9000-000000000203';
SET @omar    = '00000000-0000-4000-9000-000000000204';
SET @carla   = '00000000-0000-4000-9000-000000000205';

INSERT INTO users (id, full_name, email, phone, password_hash) VALUES
  (@nour,    'Nour Khalil',       'nour@stage.fixify',    '+961 3 418 220', @pw),
  (@georges, 'Georges Abi Nader', 'georges@stage.fixify', '+961 3 512 774', @pw),
  (@joseph,  'Joseph Khoury',     'joseph@stage.fixify',  '+961 70 233 145', @pw),
  (@ali,     'Ali Hamdan',        'ali@stage.fixify',     '+961 71 384 902', @pw),
  (@nadim,   'Nadim Saliba',      'nadim@stage.fixify',   '+961 76 120 533', @pw),
  (@hussein, 'Hussein Fares',     'hussein@stage.fixify', '+961 81 647 218', @pw),
  (@rima,    'Rima Saad',         'rima@stage.fixify',    '+961 3 905 611', @pw),
  (@fadi,    'Fadi Chamoun',      'fadi@stage.fixify',    '+961 70 518 340', @pw),
  (@layla,   'Layla Mourad',      'layla@stage.fixify',   '+961 71 260 487', @pw),
  (@omar,    'Omar Itani',        'omar@stage.fixify',    '+961 3 774 029', @pw),
  (@carla,   'Carla Hayek',       'carla@stage.fixify',   '+961 76 431 956', @pw);

INSERT INTO providers (id, bio, years_experience, area, is_accepting) VALUES
  (@georges, 'Leaks, water heaters, pumps and bathroom plumbing across Beirut. I explain what is wrong before I start, and the price you accept is the price you pay.', 14, 'Beirut', 1),
  (@joseph,  'Bathroom and kitchen installations: cisterns, mixers, shower valves. I bring the common parts with me.', 11, 'Beirut', 1),
  (@ali,     'Fast call-outs for leaks and blocked sinks in Ras Beirut and Hamra.', 6, 'Beirut', 1),
  (@nadim,   'Drains, washing machine hook-ups and water heater repairs.', 9, 'Beirut', 1),
  (@hussein, 'Pipe repairs and roof tank lines. Early mornings are fine.', 4, 'Beirut', 1);

INSERT INTO provider_categories (provider_id, category_id, base_rate) VALUES
  (@georges, @plumber, 30.00),
  (@joseph,  @plumber, 35.00),
  (@ali,     @plumber, 25.00),
  (@nadim,   @plumber, 28.00),
  (@hussein, @plumber, 40.00);

-- weekday: 0 = Sunday ... 6 = Saturday. Georges works Monday to Saturday so
-- any demo day but Sunday shows open times.
INSERT INTO provider_availability (provider_id, weekday, start_time, end_time) VALUES
  (@georges, 1, '08:00', '18:00'), (@georges, 2, '08:00', '18:00'),
  (@georges, 3, '08:00', '18:00'), (@georges, 4, '08:00', '18:00'),
  (@georges, 5, '08:00', '18:00'), (@georges, 6, '08:00', '18:00'),
  (@joseph, 1, '08:00', '16:00'), (@joseph, 2, '08:00', '16:00'),
  (@joseph, 3, '08:00', '16:00'), (@joseph, 4, '08:00', '16:00'),
  (@joseph, 5, '08:00', '16:00'),
  (@ali, 1, '09:00', '17:00'), (@ali, 3, '09:00', '17:00'),
  (@ali, 5, '09:00', '17:00'), (@ali, 6, '09:00', '17:00'),
  (@nadim, 2, '10:00', '18:00'), (@nadim, 3, '10:00', '18:00'),
  (@nadim, 4, '10:00', '18:00'), (@nadim, 5, '10:00', '18:00'),
  (@nadim, 6, '10:00', '18:00'),
  (@hussein, 1, '07:30', '13:00'), (@hussein, 2, '07:30', '13:00'),
  (@hussein, 3, '07:30', '13:00'), (@hussein, 4, '07:30', '13:00');

-- Past jobs, one review each. Averages: Georges 4.8 (6), Joseph 4.6 (5),
-- Hussein 4.5 (2), Nadim 4.3 (3), Ali 4.3 (4).
CREATE TEMPORARY TABLE stage_past (
  n           TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  provider_id CHAR(36) CHARACTER SET ascii NOT NULL,
  customer_id CHAR(36) CHARACTER SET ascii NOT NULL,
  days_ago    SMALLINT UNSIGNED NOT NULL,
  description VARCHAR(300) NOT NULL,
  address     VARCHAR(200) NOT NULL,
  price       DECIMAL(10,2) NOT NULL,
  rating      TINYINT UNSIGNED NOT NULL,
  comment     VARCHAR(300) NOT NULL
);

INSERT INTO stage_past VALUES
  ( 1, @georges, @rima,   9, 'Water dripping from the pipe under the kitchen sink.', 'Hamra, Makdessi Street, Bldg 22, 4th floor', 35.00, 5, 'Fixed the leak under the kitchen sink in under an hour and showed me what was wrong. Fair price.'),
  ( 2, @georges, @fadi,  16, 'The bathroom mixer tap is loose and leaks at the base.', 'Achrafieh, Monot Street, Bldg 7, 2nd floor', 55.00, 5, 'Replaced our old mixer tap, very clean work. Came exactly on time.'),
  ( 3, @georges, @layla, 24, 'Damp patch spreading on the wall behind the shower.', 'Mar Mikhael, Armenia Street, Bldg 31, 1st floor', 90.00, 5, 'Found the leak behind the bathroom tiles without breaking half the wall. Highly recommend.'),
  ( 4, @georges, @omar,  33, 'Very low water pressure on the upper floor since the pump was changed.', 'Verdun, Rashid Karami Street, Bldg 3, 6th floor', 45.00, 4, 'Good work on the water pump pressure. Had to come back once for a small drip, but he did it for free.'),
  ( 5, @georges, @carla, 41, 'Toilet keeps running after flushing.', 'Badaro, Badaro Street, Bldg 12, 5th floor', 30.00, 5, 'Explained everything before starting and the price matched the quote.'),
  ( 6, @georges, @rima,  58, 'Main drain blocked, water coming back up in the shower.', 'Hamra, Makdessi Street, Bldg 22, 4th floor', 60.00, 5, 'Unblocked the main drain on a Saturday morning. Lifesaver.'),
  ( 7, @joseph,  @fadi,  12, 'Toilet cistern cracked and leaking onto the floor.', 'Achrafieh, Monot Street, Bldg 7, 2nd floor', 70.00, 5, 'Installed a new toilet cistern, neat and quick.'),
  ( 8, @joseph,  @layla, 20, 'Shower valve stuck on hot.', 'Mar Mikhael, Armenia Street, Bldg 31, 1st floor', 50.00, 4, 'Solid job on the shower valve. Arrived 20 minutes late but called ahead.'),
  ( 9, @joseph,  @omar,  28, 'Weak flow from the roof tank to the kitchen.', 'Verdun, Rashid Karami Street, Bldg 3, 6th floor', 40.00, 5, 'Sorted out the low pressure on the roof tank line.'),
  (10, @joseph,  @carla, 39, 'Install a new kitchen mixer tap (tap already bought).', 'Badaro, Badaro Street, Bldg 12, 5th floor', 35.00, 5, 'Very professional, brought all the fittings with him.'),
  (11, @joseph,  @rima,  47, 'Bathroom sink tap drips all night.', 'Hamra, Makdessi Street, Bldg 22, 4th floor', 30.00, 4, 'Good work, a bit pricey for a washer change.'),
  (12, @ali,     @carla,  7, 'Bathroom sink drips from the trap.', 'Badaro, Badaro Street, Bldg 12, 5th floor', 25.00, 4, 'Fixed the dripping bathroom sink. Friendly and tidy.'),
  (13, @ali,     @omar,  15, 'Burst flexible hose under the kitchen sink.', 'Verdun, Rashid Karami Street, Bldg 3, 6th floor', 30.00, 5, 'Quick response for a burst hose under the sink.'),
  (14, @ali,     @fadi,  30, 'Kitchen sink drains very slowly.', 'Achrafieh, Monot Street, Bldg 7, 2nd floor', 25.00, 4, 'Did the job well, took a bit longer than he said.'),
  (15, @ali,     @layla, 44, 'Bad smell coming from the kitchen sink.', 'Mar Mikhael, Armenia Street, Bldg 31, 1st floor', 30.00, 4, 'Replaced the kitchen siphon, no more smell.'),
  (16, @nadim,   @rima,  18, 'Washing machine drain overflows onto the floor.', 'Hamra, Makdessi Street, Bldg 22, 4th floor', 40.00, 5, 'Rerouted the washing machine drain properly. Great advice too.'),
  (17, @nadim,   @fadi,  35, 'Water heater no longer gets hot.', 'Achrafieh, Monot Street, Bldg 7, 2nd floor', 45.00, 4, 'Fixed the water heater thermostat. Fair price.'),
  (18, @nadim,   @omar,  50, 'Balcony drain blocked, water pooling after rain.', 'Verdun, Rashid Karami Street, Bldg 3, 6th floor', 35.00, 4, 'Good work on the balcony drain.'),
  (19, @hussein, @layla, 11, 'Water dripping from the ceiling in the corridor.', 'Mar Mikhael, Armenia Street, Bldg 31, 1st floor', 65.00, 5, 'Fixed a leaking pipe in the ceiling the same morning I called.'),
  (20, @hussein, @carla, 26, 'Pipe to the roof tank leaks at a joint.', 'Badaro, Badaro Street, Bldg 12, 5th floor', 50.00, 4, 'Polite and careful, cleaned up after himself.');

-- Ids from n: requests ...0000000010nn, visits ...0000000030nn, reviews
-- ...0000000040nn. Each visit starts at 09:30 and runs 90 minutes.
INSERT INTO requests (
  id, customer_id, provider_id, category_id, service_type, description,
  address_text, requested_start, estimated_duration_minutes, status, price,
  price_status, paid_at, created_at, responded_at, completed_at)
SELECT
  CONCAT('00000000-0000-4000-9000-0000000010', LPAD(n, 2, '0')),
  customer_id, provider_id, @plumber, 'repair', description, address,
  TIMESTAMP(@d - INTERVAL days_ago DAY, '09:30'), 90, 'completed', price,
  'accepted',
  TIMESTAMP(@d - INTERVAL days_ago DAY, '11:00'),
  TIMESTAMP(@d - INTERVAL days_ago DAY, '09:30') - INTERVAL 50 HOUR,
  TIMESTAMP(@d - INTERVAL days_ago DAY, '09:30') - INTERVAL 49 HOUR,
  TIMESTAMP(@d - INTERVAL days_ago DAY, '10:55')
FROM stage_past;

INSERT INTO visits (
  id, request_id, provider_id, status, scheduled_start, scheduled_end,
  actual_start, created_at)
SELECT
  CONCAT('00000000-0000-4000-9000-0000000030', LPAD(n, 2, '0')),
  CONCAT('00000000-0000-4000-9000-0000000010', LPAD(n, 2, '0')),
  provider_id, 'done',
  TIMESTAMP(@d - INTERVAL days_ago DAY, '09:30'),
  TIMESTAMP(@d - INTERVAL days_ago DAY, '11:00'),
  TIMESTAMP(@d - INTERVAL days_ago DAY, '09:35'),
  TIMESTAMP(@d - INTERVAL days_ago DAY, '09:30') - INTERVAL 48 HOUR
FROM stage_past;

INSERT INTO reviews (id, request_id, rating, comment, created_at)
SELECT
  CONCAT('00000000-0000-4000-9000-0000000040', LPAD(n, 2, '0')),
  CONCAT('00000000-0000-4000-9000-0000000010', LPAD(n, 2, '0')),
  rating, comment,
  TIMESTAMP(@d - INTERVAL days_ago DAY, '19:10')
FROM stage_past;

-- Each past job's timeline, in the server's payload shapes. Minutes are
-- relative to the visit's 09:30 start.
INSERT INTO job_events (id, request_id, actor_user_id, event_type, payload, created_at)
SELECT
  UUID(),
  CONCAT('00000000-0000-4000-9000-0000000010', LPAD(p.n, 2, '0')),
  IF(s.by_customer, p.customer_id, p.provider_id),
  s.event_type,
  CASE s.event_type
    WHEN 'quote_proposed' THEN JSON_OBJECT('price', CAST(p.price AS CHAR))
    WHEN 'quote_accepted' THEN JSON_OBJECT('price', CAST(p.price AS CHAR))
    WHEN 'request_paid' THEN JSON_OBJECT('price', CAST(p.price AS CHAR))
    WHEN 'request_started' THEN JSON_OBJECT('visitId', CONCAT('00000000-0000-4000-9000-0000000030', LPAD(p.n, 2, '0')))
    WHEN 'request_completed' THEN JSON_OBJECT('visitId', CONCAT('00000000-0000-4000-9000-0000000030', LPAD(p.n, 2, '0')))
    WHEN 'review_created' THEN JSON_OBJECT('reviewId', CONCAT('00000000-0000-4000-9000-0000000040', LPAD(p.n, 2, '0')))
    ELSE NULL
  END,
  TIMESTAMP(@d - INTERVAL p.days_ago DAY, '09:30') + INTERVAL s.minutes MINUTE
FROM stage_past p
CROSS JOIN (
  SELECT 'request_created' AS event_type, 1 AS by_customer, -3000 AS minutes
  UNION ALL SELECT 'quote_proposed',    0, -2940
  UNION ALL SELECT 'quote_accepted',    1, -2880
  UNION ALL SELECT 'request_started',   0, 5
  UNION ALL SELECT 'request_completed', 0, 85
  UNION ALL SELECT 'request_paid',      0, 90
  UNION ALL SELECT 'review_created',    1, 580
) AS s;

DROP TEMPORARY TABLE stage_past;

-- Nour and Georges: a water heater job in progress. Visit 1 was booked for
-- two days ago, moved to yesterday at Nour's request, started and finished;
-- Georges found a corroded shut-off valve, sent a revised price with the
-- reason, and booked visit 2 for the day after tomorrow (clear of the demo
-- day's times).
SET @job = '00000000-0000-4000-9000-000000002001';
SET @v1  = '00000000-0000-4000-9000-000000003101';
SET @v2  = '00000000-0000-4000-9000-000000003102';
SET @booked   = TIMESTAMP(@d - INTERVAL 2 DAY, '09:00');
SET @moved    = TIMESTAMP(@d - INTERVAL 1 DAY, '09:00');
SET @followup = TIMESTAMP(@d + INTERVAL 2 DAY, '10:00');
SET @wall = '%Y-%m-%dT%H:%i:%s.000';

INSERT INTO requests (
  id, customer_id, provider_id, category_id, service_type, description,
  address_text, latitude, longitude, address_details, requested_start,
  estimated_duration_minutes, is_urgent, status, price, revised_price,
  price_status, created_at, responded_at)
VALUES (
  @job, @nour, @georges, @plumber, 'installation',
  'The water heater in the bathroom leaks from the bottom and the water only gets lukewarm. It is an 80-litre electric tank, about 12 years old. I would like it replaced.',
  'Achrafieh, Sursock Street, Bldg 14, 3rd floor', 33.889200, 35.518000,
  'Blue gate next to the pharmacy, ring Khalil',
  @booked, 120, 0, 'in_progress', 120.00, 165.00, 'proposed',
  TIMESTAMP(@d - INTERVAL 5 DAY, '10:12'),
  TIMESTAMP(@d - INTERVAL 5 DAY, '11:30'));

INSERT INTO visits (
  id, request_id, provider_id, status, scheduled_start, scheduled_end,
  actual_start, created_at)
VALUES
  (@v1, @job, @georges, 'done', @moved, @moved + INTERVAL 2 HOUR,
   @moved + INTERVAL 6 MINUTE, TIMESTAMP(@d - INTERVAL 5 DAY, '12:05')),
  (@v2, @job, @georges, 'scheduled', @followup, @followup + INTERVAL 2 HOUR,
   NULL, @moved + INTERVAL 115 MINUTE);

INSERT INTO request_items (
  id, request_id, name, quantity, unit, estimated_unit_price, source, sort_order)
VALUES
  (UUID(), @job, '80 L electric water heater', 1, NULL, 95.00, 'provider', 0),
  (UUID(), @job, '1/2" brass shut-off valve', 1, NULL, 12.00, 'provider', 1),
  (UUID(), @job, 'Braided flexible hose 40 cm', 2, NULL, 4.50, 'provider', 2);

INSERT INTO job_events (id, request_id, actor_user_id, event_type, payload, created_at) VALUES
  (UUID(), @job, @nour, 'request_created', NULL,
   TIMESTAMP(@d - INTERVAL 5 DAY, '10:12')),
  (UUID(), @job, @georges, 'quote_proposed', JSON_OBJECT('price', '120.00'),
   TIMESTAMP(@d - INTERVAL 5 DAY, '11:30')),
  (UUID(), @job, @nour, 'quote_accepted', JSON_OBJECT('price', '120.00'),
   TIMESTAMP(@d - INTERVAL 5 DAY, '12:05')),
  (UUID(), @job, @nour, 'visit_reschedule_proposed',
   JSON_OBJECT('visitId', @v1, 'proposedStart', DATE_FORMAT(@moved, @wall)),
   TIMESTAMP(@d - INTERVAL 4 DAY, '18:20')),
  (UUID(), @job, @georges, 'visit_rescheduled',
   JSON_OBJECT('visitId', @v1, 'from', DATE_FORMAT(@booked, @wall), 'to', DATE_FORMAT(@moved, @wall)),
   TIMESTAMP(@d - INTERVAL 4 DAY, '19:02')),
  (UUID(), @job, @georges, 'request_started', JSON_OBJECT('visitId', @v1),
   @moved + INTERVAL 6 MINUTE),
  (UUID(), @job, @georges, 'request_items_updated',
   JSON_OBJECT('added', 1, 'updated', 1, 'removed', 0),
   @moved + INTERVAL 50 MINUTE),
  (UUID(), @job, @georges, 'quote_proposed',
   JSON_OBJECT('revisedPrice', '165.00', 'reason', 'The shut-off valve behind the heater is corroded and has to be replaced before the new heater goes in.'),
   @moved + INTERVAL 100 MINUTE),
  (UUID(), @job, @georges, 'visit_added',
   JSON_OBJECT('visitId', @v2, 'scheduledStart', DATE_FORMAT(@followup, @wall), 'finishedVisitId', @v1),
   @moved + INTERVAL 115 MINUTE);

-- Everything before the revised price counts as read, so each side's
-- notifications open on the new price and the follow-up visit.
UPDATE users SET notifications_read_at = @moved + INTERVAL 90 MINUTE
WHERE id IN (@nour, @georges);

COMMIT;

SET SQL_SAFE_UPDATES = @safe_updates;
