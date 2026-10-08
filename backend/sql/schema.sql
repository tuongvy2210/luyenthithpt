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
  code          VARCHAR(10) NOT NULL COMMENT 'Ma OTP xac nhan 6 chu so',
  token         VARCHAR(100) NOT NULL COMMENT 'Token xac nhan',
  expires_at    DATETIME NOT NULL,
  attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'So lan nhap sai OTP',
  last_sent_at  DATETIME NULL COMMENT 'Thoi gian gui OTP gan nhat',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pending_email (email),
  UNIQUE KEY uq_pending_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(150) NOT NULL,
  code          VARCHAR(10) NOT NULL COMMENT 'Ma OTP reset mat khau 6 chu so',
  token         VARCHAR(100) NOT NULL COMMENT 'Reset token',
  expires_at    DATETIME NOT NULL,
  attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'So lan nhap sai OTP',
  last_sent_at  DATETIME NULL COMMENT 'Thoi gian gui OTP gan nhat',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pr_email (email),
  UNIQUE KEY uq_pr_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


