-- =============================================================
-- THPT AI DATABASE SCHEMA
-- He thong on luyen thi tot nghiep THPT tich hop AI
-- =============================================================
-- Bao gom:
--   users            : Tai khoan nguoi dung (hoc sinh + admin)
--   revoked_tokens   : Danh sach den JWT access token da bi thu hoi
--   refresh_tokens   : Bang luu refresh token da bam (JWT rotation)
--   pending_users    : Dang ky cho xac nhan OTP qua email
--   password_resets  : Yeu cau dat lai mat khau qua OTP email
--   subjects         : Danh muc mon hoc (Toan, Ly, Hoa, ...)
--   topics           : Chu de thuoc moi mon hoc (nen tang cho phan AI)
--   exams            : De thi (lien ket voi mon hoc)
--   questions        : Cau hoi cua tung de thi (MCQ / Dung-Sai / Ngan)
--   exam_attempts    : Luot lam bai cua hoc sinh
--   attempt_answers  : Dap an tung cau cua moi luot lam bai
-- =============================================================


-- -------------------------------------------------------------
-- Bang: users
-- Luu tru thong tin tai khoan nguoi dung (hoc sinh va quan tri vien).
-- Ho tro dang nhap bang email/mat khau va Google OAuth.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT        COMMENT 'Khoa chinh, dinh danh duy nhat cua nguoi dung',
  email         VARCHAR(150) NOT NULL                       COMMENT 'Dia chi email dung de dang nhap, phai duy nhat trong he thong',
  phone         VARCHAR(15)  NULL                           COMMENT 'So dien thoai (tuy chon), dinh dang chuan +84, phai duy nhat neu co',
  password_hash VARCHAR(255) NOT NULL DEFAULT ''            COMMENT 'Bam bcrypt cua mat khau; de trong neu dang nhap bang Google OAuth',
  full_name     VARCHAR(100) NOT NULL                       COMMENT 'Ho va ten day du cua nguoi dung',
  google_id     VARCHAR(128) NULL                           COMMENT 'Sub ID cua tai khoan Google (OAuth 2.0); NULL neu dang ky thuong',
  avatar_url    VARCHAR(255) NULL                           COMMENT 'Duong dan anh dai dien: URL Google hoac duong dan file noi bo /uploads/avatars/...',
  birth_date    DATE         NULL                           COMMENT 'Ngay sinh (tuy chon), dinh dang YYYY-MM-DD',
  gender        ENUM('MALE','FEMALE','OTHER') NULL          COMMENT 'Gioi tinh: MALE=Nam | FEMALE=Nu | OTHER=Khac',
  school        VARCHAR(150) NULL                           COMMENT 'Ten truong hoc dang theo hoc (tuy chon)',
  province      VARCHAR(100) NULL                           COMMENT 'Tinh/Thanh pho dang sinh song (tuy chon)',
  target_exam   ENUM('THPT','DGNL_HCM','DGNL_HN','DGTD_BK') NULL
                                                            COMMENT 'Ky thi muc tieu: THPT=Tot nghiep THPT | DGNL_HCM=DH Quoc gia HCM | DGNL_HN=DH Quoc gia HN | DGTD_BK=DH Bach Khoa',
  role          ENUM('STUDENT','ADMIN') NOT NULL DEFAULT 'STUDENT'
                                                            COMMENT 'Vai tro: STUDENT=Hoc sinh | ADMIN=Quan tri vien',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1             COMMENT 'Trang thai tai khoan: 1=Dang hoat dong | 0=Da bi khoa',
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                                            COMMENT 'Thoi diem tao tai khoan',
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                                                            COMMENT 'Thoi diem cap nhat thong tin gan nhat (tu dong)',
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email     (email),
  UNIQUE KEY uq_users_phone     (phone),
  UNIQUE KEY uq_users_google_id (google_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Tai khoan nguoi dung: ho tro dang nhap email/mat khau va Google OAuth';


-- -------------------------------------------------------------
-- Bang: revoked_tokens
-- Danh sach den (blacklist) cac JWT access token da bi thu hoi
-- truoc khi het han (dung ky, dang xuat). Kiem tra theo truong jti.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti        VARCHAR(255) NOT NULL COMMENT 'JWT ID (jti claim) duy nhat cua access token bi thu hoi',
  expires_at DATETIME     NOT NULL COMMENT 'Thoi diem het han goc cua token; dung de don dep ban ghi cu',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                   COMMENT 'Thoi diem token bi dua vao danh sach den',
  PRIMARY KEY (jti)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh sach den JWT access token: bao ve chong tai su dung sau dang xuat';


-- -------------------------------------------------------------
-- Bang: refresh_tokens
-- Luu giu refresh token da bam SHA-256 de ho tro JWT Token Rotation.
-- Khong bao gio luu token goc, chi luu bam.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  user_id    INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den users.id (xoa cascade khi user bi xoa)',
  token_hash CHAR(64)     NOT NULL                 COMMENT 'Bam SHA-256 cua refresh token goc (khong luu token goc de bao mat)',
  expires_at DATETIME     NOT NULL                 COMMENT 'Thoi diem het han cua refresh token nay',
  revoked_at DATETIME     NULL                     COMMENT 'Thoi diem bi thu hoi; NULL = con hieu luc; phat hien token reuse neu NULL->NOT NULL',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                   COMMENT 'Thoi diem cap phat refresh token',
  PRIMARY KEY (id),
  UNIQUE KEY uq_rt_hash  (token_hash),
  KEY        idx_rt_user (user_id),
  CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Refresh token da bam: ho tro JWT rotation va phat hien tai su dung token';


-- -------------------------------------------------------------
-- Bang: pending_users
-- Luu tam thong tin dang ky cua nguoi dung cho den khi xac nhan OTP.
-- Ban ghi se bi xoa sau khi xac nhan thanh cong hoac het han.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pending_users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  email         VARCHAR(150) NOT NULL                 COMMENT 'Email dang ky (chua xac nhan); upsert neu gui lai OTP',
  full_name     VARCHAR(100) NOT NULL                 COMMENT 'Ho ten nguoi dung nhap luc dang ky',
  phone         VARCHAR(15)  NULL                     COMMENT 'So dien thoai (tuy chon), dinh dang chuan +84',
  password_hash VARCHAR(255) NOT NULL                 COMMENT 'Bam bcrypt mat khau; giu nguyen khi gui lai OTP (khong ghi de)',
  code          VARCHAR(64)  NOT NULL                 COMMENT 'Bam SHA-256 cua ma OTP 6 chu so; NULL hoa sau khi bi vo hieu do nhap sai qua so lan',
  token         VARCHAR(100) NULL                     COMMENT 'Token xac nhan du phong (tuy chon, hien khong su dung)',
  expires_at    DATETIME     NOT NULL                 COMMENT 'Thoi diem OTP het han (15 phut sau khi gui)',
  attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0   COMMENT 'So lan nhap sai OTP; >= 5 lan -> vo hieu hoa OTP, phai gui lai',
  last_sent_at  DATETIME     NULL                     COMMENT 'Thoi diem gui OTP gan nhat; dung de ap cooldown 60 giay',
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                       COMMENT 'Thoi diem tao ban ghi dang ky tam',
  PRIMARY KEY (id),
  UNIQUE KEY uq_pending_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Dang ky cho xac nhan: luu tam thong tin truoc khi nguoi dung xac nhan OTP qua email';


-- -------------------------------------------------------------
-- Bang: password_resets
-- Quan ly yeu cau dat lai mat khau qua ma OTP gui ve email.
-- Moi email chi co 1 yeu cau hoat dong tai mot thoi diem.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_resets (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  email        VARCHAR(150) NOT NULL                 COMMENT 'Email yeu cau dat lai mat khau; upsert neu gui lai OTP',
  code         VARCHAR(64)  NOT NULL                 COMMENT 'Bam SHA-256 cua ma OTP 6 chu so de dat lai mat khau',
  token        VARCHAR(100) NULL                     COMMENT 'Token du phong (tuy chon, hien khong su dung)',
  expires_at   DATETIME     NOT NULL                 COMMENT 'Thoi diem OTP het han (15 phut sau khi gui)',
  attempts     TINYINT UNSIGNED NOT NULL DEFAULT 0   COMMENT 'So lan nhap sai OTP; >= 5 lan -> vo hieu hoa, phai gui lai',
  last_sent_at DATETIME     NULL                     COMMENT 'Thoi diem gui OTP gan nhat; dung de ap cooldown 60 giay',
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                     COMMENT 'Thoi diem tao yeu cau dat lai mat khau',
  PRIMARY KEY (id),
  UNIQUE KEY uq_pr_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Yeu cau dat lai mat khau qua OTP email: moi email chi co 1 yeu cau hoat dong';


-- -------------------------------------------------------------
-- Bang: subjects
-- Danh muc mon hoc trong he thong (Toan, Ly, Hoa, Sinh, Van, Su, Dia, Anh).
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  code        VARCHAR(20)  NOT NULL                 COMMENT 'Ma mon hoc viet tat, duy nhat: TOAN | LY | HOA | ANH (giai doan hien tai lam 4 mon)',
  name        VARCHAR(100) NOT NULL                 COMMENT 'Ten day du cua mon hoc (vi du: Toan, Vat ly, Hoa hoc)',
  is_hot      TINYINT(1)   NOT NULL DEFAULT 0       COMMENT 'Danh dau mon hoc noi bat/pho bien: 1=Hot | 0=Binh thuong',
  order_index INT          NOT NULL DEFAULT 0       COMMENT 'Thu tu hien thi tren giao dien (so nho hien truoc)',
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                   COMMENT 'Thoi diem them mon hoc vao he thong',
  PRIMARY KEY (id),
  UNIQUE KEY uq_subjects_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh muc mon hoc; lien ket voi de thi (exams) qua truong subject_code';


-- -------------------------------------------------------------
-- Bang: topics
-- Chu de cua tung mon hoc, la nen tang de phan tich nang luc hoc sinh
-- (Topic Mastery, phat hien diem yeu, Recommendation Engine).
-- Ten chu de phai duy nhat trong cung 1 mon (subject_code + name unique).
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS topics (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  subject_code VARCHAR(20)  NOT NULL                 COMMENT 'Khoa ngoai tro den subjects.code (cap nhat cascade khi doi ma mon)',
  name         VARCHAR(150) NOT NULL                 COMMENT 'Ten chu de, phai duy nhat trong cung 1 mon hoc',
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                     COMMENT 'Thoi diem tao chu de',
  PRIMARY KEY (id),
  UNIQUE KEY uq_topics_subject_name (subject_code, name)   COMMENT 'Khong cho trung ten chu de trong cung 1 mon',
  KEY        idx_topics_subject     (subject_code)         COMMENT 'Index tang toc loc chu de theo mon',
  CONSTRAINT fk_topics_subject FOREIGN KEY (subject_code) REFERENCES subjects (code) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Chu de cua mon hoc: nen tang cho phan tich nang luc AI (Topic Mastery)';


-- -------------------------------------------------------------
-- Bang: exams
-- Thong tin tong quan moi de thi (khong chua cau hoi, cau hoi o bang questions).
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exams (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT       COMMENT 'Khoa chinh tu tang',
  title            VARCHAR(255) NOT NULL                      COMMENT 'Tieu de de thi, vi du: "De thi thu THPT 2026 mon Toan - De so 01"',
  subject_code     VARCHAR(20)  NOT NULL                      COMMENT 'Khoa ngoai tro den subjects.code (cap nhat cascade)',
  exam_type        ENUM('THPT','DGNL_HCM','DGNL_HN','DGTD_BK') NOT NULL DEFAULT 'THPT'
                                                              COMMENT 'Loai ky thi: THPT=Tot nghiep | DGNL_HCM=DH QG HCM | DGNL_HN=DH QG HN | DGTD_BK=Bach Khoa',
  duration_minutes INT          NOT NULL DEFAULT 90           COMMENT 'Thoi gian lam bai tinh bang phut (mac dinh 90 phut)',
  total_score      DECIMAL(4,2) NOT NULL DEFAULT 10.00        COMMENT 'Tong diem toi da cua de thi (mac dinh 10.00)',
  question_count   INT          NOT NULL DEFAULT 22           COMMENT 'Tong so cau hoi trong de (mac dinh 22 cau theo cau truc Bo GD&DT 2025)',
  attempt_count    INT          NOT NULL DEFAULT 0            COMMENT 'So luot lam bai tich luy (tang dan moi khi co hoc sinh nop bai)',
  description      TEXT         NULL                          COMMENT 'Mo ta ngan ve de thi: cau truc, phan, huong dan lam bai',
  is_published     TINYINT(1)   NOT NULL DEFAULT 1            COMMENT 'Trang thai xuat ban: 1=Cong khai (hoc sinh co the lam) | 0=An (chi admin thay)',
  created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                                              COMMENT 'Thoi diem tao de thi',
  updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                                                              COMMENT 'Thoi diem chinh sua de thi gan nhat (tu dong)',
  PRIMARY KEY (id),
  KEY        idx_exams_subject      (subject_code)            COMMENT 'Index tang toc loc de theo mon hoc',
  KEY        idx_exams_type          (exam_type)              COMMENT 'Index tang toc loc theo loai ky thi',
  KEY        idx_exams_created       (created_at)             COMMENT 'Index tang toc sap xep theo thoi gian tao',
  CONSTRAINT fk_exams_subject FOREIGN KEY (subject_code) REFERENCES subjects (code) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='De thi: thong tin tong quat; cau hoi chi tiet luu tai bang questions';


-- -------------------------------------------------------------
-- Bang: questions
-- Chua toan bo cau hoi cua tung de thi, phan loai theo 3 phan:
--   Phan I  : Trac nghiem nhieu phuong an (MCQ)
--   Phan II : Trac nghiem Dung/Sai (TRUE_FALSE)
--   Phan III: Tra loi ngan - dien so (SHORT_ANSWER)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS questions (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  exam_id             INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den exams.id (xoa cascade khi xoa de thi)',
  part                ENUM('I','II','III') NOT NULL         COMMENT 'Phan de: I=MCQ | II=Dung-Sai | III=Tra loi ngan',
  order_index         INT          NOT NULL                 COMMENT 'Thu tu hien thi cau hoi trong cung mot phan (bat dau tu 1)',
  type                ENUM('MCQ','TRUE_FALSE','SHORT_ANSWER') NOT NULL
                                                            COMMENT 'Loai cau hoi: MCQ=Chon mot | TRUE_FALSE=Dung sai | SHORT_ANSWER=Nhap so',
  content             TEXT         NOT NULL                 COMMENT 'Noi dung de cau hoi (dang plain text hoac LaTeX)',
  image_url           VARCHAR(500) NULL                     COMMENT 'Duong dan hinh anh minh hoa cho cau hoi (neu co)',
  options_json        JSON         NULL                     COMMENT 'Danh sach phuong an cho MCQ; mang [{key,text}]; NULL neu khong phai MCQ',
  statements_json     JSON         NULL                     COMMENT 'Danh sach menh de cho TRUE_FALSE; mang [{key,text}]; NULL neu khong phai TRUE_FALSE',
  correct_answer_json JSON         NOT NULL                 COMMENT 'Dap an dung: MCQ="D" | TRUE_FALSE={a:true,b:false,...} | SHORT_ANSWER="3.14"',
  points              DECIMAL(4,2) NOT NULL                 COMMENT 'Diem toi da cua cau hoi (MCQ:0.25 | TRUE_FALSE:1.00 | SHORT_ANSWER:0.50)',
  topic_id            INT UNSIGNED NULL                     COMMENT 'Khoa ngoai tro den topics.id; NULL neu cau hoi cu chua gan chu de',
  difficulty          ENUM('EASY','MEDIUM','HARD') NULL     COMMENT 'Do kho cua cau hoi: EASY=De | MEDIUM=Trung binh | HARD=Kho; NULL neu chua phan loai',
  explanation         TEXT         NULL                     COMMENT 'Loi giai chi tiet hien thi sau khi nop bai (co the NULL neu chua co)',
  created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                             COMMENT 'Thoi diem them cau hoi vao he thong',
  PRIMARY KEY (id),
  KEY idx_questions_exam_part_order (exam_id, part, order_index)
                                             COMMENT 'Index composite tang toc truy van cau hoi theo de + phan + thu tu',
  KEY idx_questions_topic            (topic_id)
                                             COMMENT 'Index tang toc truy van cau hoi theo chu de (dung cho Learning Analytics)',
  KEY idx_questions_difficulty       (difficulty)
                                             COMMENT 'Index tang toc loc cau hoi theo do kho',
  CONSTRAINT fk_questions_exam  FOREIGN KEY (exam_id)  REFERENCES exams   (id) ON DELETE CASCADE,
  CONSTRAINT fk_questions_topic FOREIGN KEY (topic_id) REFERENCES topics   (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Cau hoi cua de thi: phan loai MCQ/Dung-Sai/Ngan, chua dap an bam mat de chong gian lan';


-- -------------------------------------------------------------
-- Bang: exam_attempts
-- Ghi nhan moi luot lam bai cua hoc sinh: ket qua tong quat va thoi gian.
-- Chi tiet tung cau tra loi luu trong bang attempt_answers.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exam_attempts (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  user_id          INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den users.id; hoc sinh thuc hien luot lam bai nay',
  exam_id          INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den exams.id; de thi duoc lam trong luot nay',
  score            DECIMAL(4,2) NOT NULL DEFAULT 0.00    COMMENT 'Diem thuc te dat duoc (cham tu dong, thang 10)',
  total_score      DECIMAL(4,2) NOT NULL DEFAULT 10.00   COMMENT 'Tong diem toi da cua de thi tai thoi diem lam bai',
  correct_count    INT          NOT NULL DEFAULT 0        COMMENT 'So cau tra loi dung hoan toan (tinh theo he thong cham)',
  total_questions  INT          NOT NULL DEFAULT 0        COMMENT 'Tong so cau hoi cua de tai thoi diem nop bai',
  duration_seconds INT          NOT NULL DEFAULT 0        COMMENT 'Thoi gian hoc sinh lam bai thuc te tinh bang giay',
  submitted_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                                         COMMENT 'Thoi diem hoc sinh nop bai',
  PRIMARY KEY (id),
  KEY idx_attempts_user_exam       (user_id, exam_id)       COMMENT 'Index tang toc truy van lich su lam bai theo user + de thi',
  KEY idx_attempts_user_submitted  (user_id, submitted_at)  COMMENT 'Index tang toc sap xep lich su lam bai theo thoi gian',
  CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_attempts_exam FOREIGN KEY (exam_id) REFERENCES exams (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Ket qua tong hop moi luot lam bai; chi tiet tung cau xem bang attempt_answers';


-- -------------------------------------------------------------
-- Bang: attempt_answers
-- Luu dap an cua hoc sinh cho tung cau hoi trong mot luot lam bai.
-- Dung de hien thi ket qua chi tiet va tinh diem lai khi can.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attempt_answers (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  attempt_id        INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den exam_attempts.id (xoa cascade khi xoa luot lam bai)',
  question_id       INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den questions.id (xoa cascade khi xoa cau hoi)',
  user_answer_json  JSON         NULL                     COMMENT 'Dap an hoc sinh chon: MCQ="A" | TRUE_FALSE={a:true,...} | SHORT_ANSWER="10" | NULL=bo qua',
  is_correct        TINYINT(1)   NOT NULL DEFAULT 0       COMMENT 'Ket qua toan cau: 1=Dung hoan toan | 0=Sai hoac chua du (dung cho MCQ va SHORT_ANSWER)',
  correct_sub_count TINYINT      NULL                     COMMENT 'So y dung trong cau TRUE_FALSE (0-4); NULL neu khong phai TRUE_FALSE',
  earned_points     DECIMAL(4,2) NOT NULL DEFAULT 0.00    COMMENT 'Diem thuc te dat duoc cho cau nay sau khi cham',
  max_points        DECIMAL(4,2) NOT NULL DEFAULT 0.00    COMMENT 'Diem toi da cua cau nay tai thoi diem cham bai',
  PRIMARY KEY (id),
  KEY idx_attempt_answers_attempt (attempt_id, question_id)
                                   COMMENT 'Index composite tang toc truy van tat ca dap an cua mot luot lam bai',
  CONSTRAINT fk_answers_attempt  FOREIGN KEY (attempt_id)  REFERENCES exam_attempts (id) ON DELETE CASCADE,
  CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions     (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Dap an chi tiet tung cau cua moi luot lam bai: dung de xem lai ket qua va phan tich sai sot';


-- -------------------------------------------------------------
-- Bang: practice_sessions
-- Moi luot luyen tap nhanh theo chu de (khong thuoc de thi nao), tach rieng khoi exam_attempts
-- vi exam_attempts bat buoc gan voi mot de thi. Ket qua van duoc tinh vao Learning Analytics.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS practice_sessions (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  user_id         INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den users.id; hoc sinh luyen tap',
  topic_id        INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den topics.id; chu de duoc luyen',
  total_questions INT          NOT NULL DEFAULT 0       COMMENT 'So cau trong luot luyen tap',
  correct_count   INT          NOT NULL DEFAULT 0       COMMENT 'So cau tra loi dung hoan toan',
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Thoi diem nop bai luyen tap',
  PRIMARY KEY (id),
  KEY idx_practice_sessions_user (user_id, created_at),
  CONSTRAINT fk_practice_sessions_user  FOREIGN KEY (user_id)  REFERENCES users  (id) ON DELETE CASCADE,
  CONSTRAINT fk_practice_sessions_topic FOREIGN KEY (topic_id) REFERENCES topics (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Luot luyen tap nhanh theo chu de';

-- -------------------------------------------------------------
-- Bang: practice_answers
-- Dap an tung cau trong mot luot luyen tap theo chu de.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS practice_answers (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  session_id  INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den practice_sessions.id',
  user_id     INT UNSIGNED NOT NULL                 COMMENT 'Nguoi tra loi (lap lai de truy van thong ke nhanh)',
  question_id INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den questions.id',
  is_correct  TINYINT(1)   NOT NULL DEFAULT 0       COMMENT '1=Dung hoan toan | 0=Sai hoac bo trong',
  answered_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Thoi diem nop bai',
  PRIMARY KEY (id),
  KEY idx_practice_answers_user_question (user_id, question_id),
  KEY idx_practice_answers_session (session_id),
  CONSTRAINT fk_practice_answers_session  FOREIGN KEY (session_id)  REFERENCES practice_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_practice_answers_user     FOREIGN KEY (user_id)     REFERENCES users             (id) ON DELETE CASCADE,
  CONSTRAINT fk_practice_answers_question FOREIGN KEY (question_id) REFERENCES questions         (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Dap an tung cau trong luot luyen tap theo chu de';

-- -------------------------------------------------------------
-- Bang: system_settings
-- Luu tru cau hinh he thong (branding, thi & cham diem, bao mat, email, he thong)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_settings (
  `key`        VARCHAR(80)  NOT NULL PRIMARY KEY COMMENT 'Ma dinh danh setting duy nhat',
  group_name   VARCHAR(40)  NOT NULL DEFAULT 'general' COMMENT 'Nhom cai dat: general | exam | security | email | maintenance',
  value_type   VARCHAR(20)  NOT NULL DEFAULT 'STRING' COMMENT 'Kieu du lieu: STRING | NUMBER | BOOLEAN | JSON',
  value        LONGTEXT     NOT NULL COMMENT 'Gia tri setting da duoc serialize',
  is_public    TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1: client cong khai doc duoc | 0: chi admin',
  description  VARCHAR(255) NULL COMMENT 'Mo ta y nghia setting',
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_system_settings_group (group_name),
  KEY idx_system_settings_public (is_public)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Cau hinh he thong toan dien';

-- -------------------------------------------------------------
-- Bang: study_plans
-- Lo trinh on tap ca nhan hoa da tao (AI sap xep hoac lo trinh mau rule-based).
-- Moi lan tao lai la mot dong moi (giu lich su); trang ca nhan hien lo trinh moi nhat cua tung mon.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS study_plans (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT 'Khoa chinh tu tang',
  user_id      INT UNSIGNED NOT NULL                 COMMENT 'Khoa ngoai tro den users.id; chu cua lo trinh',
  subject_code VARCHAR(20)  NOT NULL                 COMMENT 'Khoa ngoai tro den subjects.code; mon hoc',
  source       ENUM('AI', 'RULE_BASED') NOT NULL     COMMENT 'AI = LLM sap xep | RULE_BASED = lo trinh mau theo diem uu tien',
  total_days   TINYINT UNSIGNED NOT NULL             COMMENT 'So ngay cua lo trinh (3-30)',
  options      JSON         NOT NULL                 COMMENT 'Rang buoc hoc sinh chon: days, minutesPerDay, examDate, targetScore, note',
  summary      TEXT         NULL                     COMMENT 'Tom tat chien luoc (chi co khi AI sap xep)',
  tips         JSON         NOT NULL                 COMMENT 'Mang loi khuyen',
  notice       VARCHAR(255) NULL                     COMMENT 'Thong bao khi phai dung lo trinh du phong',
  days         JSON         NOT NULL                 COMMENT 'Mang cac ngay: day, topicId, topicName, activity, questionCount, difficulty, reason',
  done_days    JSON         NOT NULL                 COMMENT 'Mang so thu tu cac ngay hoc sinh da danh dau hoan thanh',
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Thoi diem tao lo trinh',
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Lan cap nhat cuoi (danh dau hoan thanh)',
  PRIMARY KEY (id),
  KEY idx_study_plans_user_subject (user_id, subject_code, created_at),
  CONSTRAINT fk_study_plans_user    FOREIGN KEY (user_id)      REFERENCES users    (id)   ON DELETE CASCADE,
  CONSTRAINT fk_study_plans_subject FOREIGN KEY (subject_code) REFERENCES subjects (code) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Lo trinh on tap ca nhan hoa da tao, kem tien do hoan thanh';
