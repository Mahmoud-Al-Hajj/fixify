## 6. DataBase:

```
CREATE DATABASE IF NOT EXISTS fixify
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE fixify;


CREATE TABLE users (
  id                   CHAR(36) CHARACTER SET ascii NOT NULL,
  full_name            VARCHAR(120) NOT NULL,
  email                VARCHAR(255) NOT NULL,
  phone                VARCHAR(30)  NOT NULL,
  password_hash        CHAR(60) CHARACTER SET ascii NOT NULL,
  avatar_url           VARCHAR(500),
  push_token           VARCHAR(255),
  reset_token_hash     CHAR(64) CHARACTER SET ascii,
  reset_expires_at     DATETIME(3),

  notifications_read_at DATETIME(3),

  created_at           DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at           DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                                   ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE providers (
  id               CHAR(36) CHARACTER SET ascii NOT NULL,
  bio              VARCHAR(1000),
  years_experience TINYINT UNSIGNED,
  area             VARCHAR(80),
  is_accepting     TINYINT(1)  NOT NULL DEFAULT 1,
  created_at       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                               ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT fk_providers_user FOREIGN KEY (id)
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_providers_years CHECK (years_experience BETWEEN 0 AND 70),
  KEY idx_providers_area (area)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE categories (
  id   SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(60) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE provider_categories (
  provider_id CHAR(36) CHARACTER SET ascii NOT NULL,
  category_id SMALLINT UNSIGNED NOT NULL,
  base_rate   DECIMAL(10,2),
  PRIMARY KEY (provider_id, category_id),
  CONSTRAINT fk_pc_provider FOREIGN KEY (provider_id)
    REFERENCES providers(id) ON DELETE CASCADE,
  CONSTRAINT fk_pc_category FOREIGN KEY (category_id)
    REFERENCES categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE provider_availability (
  provider_id CHAR(36) CHARACTER SET ascii NOT NULL,
  weekday     TINYINT UNSIGNED NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  PRIMARY KEY (provider_id, weekday, start_time),
  CONSTRAINT fk_avail_provider FOREIGN KEY (provider_id)
    REFERENCES providers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE requests (
  id             CHAR(36) CHARACTER SET ascii NOT NULL,
  customer_id    CHAR(36) CHARACTER SET ascii NOT NULL,
  provider_id    CHAR(36) CHARACTER SET ascii NOT NULL,
  category_id    SMALLINT UNSIGNED NOT NULL,
  service_type   VARCHAR(12),
  description    VARCHAR(2000) NOT NULL,
  address_text   VARCHAR(300)  NOT NULL,

  requested_start            DATETIME(3),

  estimated_duration_minutes SMALLINT UNSIGNED,

  is_urgent      TINYINT(1)  NOT NULL DEFAULT 0,

  status         VARCHAR(12) NOT NULL DEFAULT 'pending',

  ai_status      VARCHAR(10) NOT NULL DEFAULT 'pending',
  ai_analysis    JSON,

  price          DECIMAL(10,2),
  price_status   VARCHAR(10) NOT NULL DEFAULT 'none',
  paid_at        DATETIME(3),

  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  responded_at   DATETIME(3),
  completed_at   DATETIME(3),

  PRIMARY KEY (id),

  UNIQUE KEY uq_req_id_provider (id, provider_id),

  CONSTRAINT fk_req_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  CONSTRAINT fk_req_provider FOREIGN KEY (provider_id) REFERENCES providers(id),
  CONSTRAINT fk_req_category FOREIGN KEY (category_id) REFERENCES categories(id),

  KEY idx_req_provider_status (provider_id, status, created_at),
  KEY idx_req_customer_status (customer_id, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE visits (
  id              CHAR(36) CHARACTER SET ascii NOT NULL,
  request_id      CHAR(36) CHARACTER SET ascii NOT NULL,

  provider_id     CHAR(36) CHARACTER SET ascii NOT NULL,

  status          VARCHAR(12) NOT NULL DEFAULT 'scheduled',

  scheduled_start DATETIME(3) NOT NULL,
  scheduled_end   DATETIME(3) NOT NULL,

  proposed_start  DATETIME(3),
  proposed_by     CHAR(36) CHARACTER SET ascii,

  actual_start    DATETIME(3),

  created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                              ON UPDATE CURRENT_TIMESTAMP(3),

  active_slot     DATETIME(3) GENERATED ALWAYS AS (
                    CASE WHEN status = 'cancelled'
                         THEN NULL ELSE scheduled_start END) STORED,

  PRIMARY KEY (id),
  UNIQUE KEY uq_visits_provider_active_slot (provider_id, active_slot),

  CONSTRAINT fk_visits_request FOREIGN KEY (request_id, provider_id)
    REFERENCES requests(id, provider_id) ON DELETE CASCADE,
  CONSTRAINT fk_visits_proposed_by FOREIGN KEY (proposed_by)
    REFERENCES users(id),

  KEY idx_visits_provider_time (provider_id, scheduled_start, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE job_events (
  id            CHAR(36) CHARACTER SET ascii NOT NULL,
  request_id    CHAR(36) CHARACTER SET ascii NOT NULL,
  actor_user_id CHAR(36) CHARACTER SET ascii,
  event_type    VARCHAR(40) NOT NULL,
  payload       JSON,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT fk_events_request FOREIGN KEY (request_id)
    REFERENCES requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_events_actor FOREIGN KEY (actor_user_id)
    REFERENCES users(id) ON DELETE SET NULL,
  KEY idx_events_request_time (request_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE request_photos (
  id         CHAR(36) CHARACTER SET ascii NOT NULL,
  request_id CHAR(36) CHARACTER SET ascii NOT NULL,
  url        VARCHAR(500) NOT NULL,
  kind       VARCHAR(10)  NOT NULL,
  created_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT fk_photos_request FOREIGN KEY (request_id)
    REFERENCES requests(id) ON DELETE CASCADE,
  KEY idx_photos_request_kind (request_id, kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE reviews (
  id         CHAR(36) CHARACTER SET ascii NOT NULL,
  request_id CHAR(36) CHARACTER SET ascii NOT NULL,
  rating     TINYINT UNSIGNED NOT NULL,
  comment    VARCHAR(1000),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_reviews_request (request_id),
  CONSTRAINT fk_reviews_request FOREIGN KEY (request_id)
    REFERENCES requests(id),
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;



INSERT INTO categories (name) VALUES
  ('Electrician'), ('Plumber'), ('AC & Refrigeration'), ('Carpenter'),
  ('Painter'), ('Appliance Repair'), ('Generator & Solar'), ('Aluminium & Glass'),
  ('Tiling & Masonry'), ('Locksmith'), ('Satellite & Internet'), ('Cleaning'),
  ('Moving & Delivery'), ('Pest Control'), ('Welding & Metalwork');



```
