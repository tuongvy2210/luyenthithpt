-- Cau truc CSDL giai doan 1: Tai khoan + JWT refresh token
-- (Cac bang mon hoc, cau hoi, de thi, lich su lam bai... se bo sung o cac phase sau)

CREATE TABLE IF NOT EXISTS users (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email        VARCHAR(150) NOT NULL,
  phone        VARCHAR(15) NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name    VARCHAR(100) NOT NULL,
  avatar_url   VARCHAR(255) NULL,
  birth_date   DATE NULL,
  gender       ENUM('MALE', 'FEMALE', 'OTHER') NULL,
  grade        TINYINT UNSIGNED NULL,
  school       VARCHAR(150) NULL,
  province     VARCHAR(100) NULL,
  target_exam  ENUM('THPT', 'DGNL_HCM', 'DGNL_HN', 'DGTD_BK') NULL,
  role         ENUM('STUDENT', 'ADMIN') NOT NULL DEFAULT 'STUDENT',
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti        VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (jti)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  token_hash  CHAR(64) NOT NULL COMMENT 'SHA-256 cua refresh token, khong luu token goc',
  expires_at  DATETIME NOT NULL,
  revoked_at  DATETIME NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rt_hash (token_hash),
  KEY idx_rt_user (user_id),
  CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pending_users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(150) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  phone         VARCHAR(15) NULL,
  grade         TINYINT UNSIGNED NULL,
  password_hash VARCHAR(255) NOT NULL,
  code          VARCHAR(64) NOT NULL COMMENT 'Hash SHA-256 ma OTP xac nhan',
  token         VARCHAR(100) NULL COMMENT 'Token xac nhan (tuy chon)',
  expires_at    DATETIME NOT NULL,
  attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'So lan nhap sai OTP',
  last_sent_at  DATETIME NULL COMMENT 'Thoi gian gui OTP gan nhat',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pending_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(150) NOT NULL,
  code          VARCHAR(64) NOT NULL COMMENT 'Hash SHA-256 ma OTP reset mat khau',
  token         VARCHAR(100) NULL COMMENT 'Reset token (tuy chon)',
  expires_at    DATETIME NOT NULL,
  attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'So lan nhap sai OTP',
  last_sent_at  DATETIME NULL COMMENT 'Thoi gian gui OTP gan nhat',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pr_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subjects (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(20) NOT NULL,
  name        VARCHAR(100) NOT NULL,
  is_hot      TINYINT(1) NOT NULL DEFAULT 0,
  order_index INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subjects_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exams (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title            VARCHAR(255) NOT NULL,
  subject_code     VARCHAR(20) NOT NULL,
  grade            TINYINT UNSIGNED NOT NULL,
  exam_type        ENUM('THPT', 'DGNL_HCM', 'DGNL_HN', 'DGTD_BK') NOT NULL DEFAULT 'THPT',
  duration_minutes INT NOT NULL DEFAULT 90,
  total_score      DECIMAL(4,2) NOT NULL DEFAULT 10.00,
  question_count   INT NOT NULL DEFAULT 22,
  attempt_count    INT NOT NULL DEFAULT 0,
  description      TEXT NULL,
  is_published     TINYINT(1) NOT NULL DEFAULT 1,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_exams_subject_grade (subject_code, grade),
  KEY idx_exams_type (exam_type),
  KEY idx_exams_created (created_at),
  CONSTRAINT fk_exams_subject FOREIGN KEY (subject_code) REFERENCES subjects (code) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS questions (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  exam_id             INT UNSIGNED NOT NULL,
  part                ENUM('I', 'II', 'III') NOT NULL,
  order_index         INT NOT NULL,
  type                ENUM('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER') NOT NULL,
  content             TEXT NOT NULL,
  options_json        JSON NULL,
  statements_json     JSON NULL,
  correct_answer_json JSON NOT NULL,
  points              DECIMAL(4,2) NOT NULL,
  explanation         TEXT NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_questions_exam_part_order (exam_id, part, order_index),
  CONSTRAINT fk_questions_exam FOREIGN KEY (exam_id) REFERENCES exams (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exam_attempts (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id          INT UNSIGNED NOT NULL,
  exam_id          INT UNSIGNED NOT NULL,
  score            DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  total_score      DECIMAL(4,2) NOT NULL DEFAULT 10.00,
  correct_count    INT NOT NULL DEFAULT 0,
  total_questions  INT NOT NULL DEFAULT 0,
  duration_seconds INT NOT NULL DEFAULT 0,
  submitted_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attempts_user_exam (user_id, exam_id),
  KEY idx_attempts_user_submitted (user_id, submitted_at),
  CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_attempts_exam FOREIGN KEY (exam_id) REFERENCES exams (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attempt_answers (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  attempt_id        INT UNSIGNED NOT NULL,
  question_id       INT UNSIGNED NOT NULL,
  user_answer_json  JSON NULL,
  is_correct        TINYINT(1) NOT NULL DEFAULT 0,
  correct_sub_count TINYINT NULL,
  earned_points     DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  max_points        DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (id),
  KEY idx_attempt_answers_attempt (attempt_id, question_id),
  CONSTRAINT fk_answers_attempt FOREIGN KEY (attempt_id) REFERENCES exam_attempts (id) ON DELETE CASCADE,
  CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



