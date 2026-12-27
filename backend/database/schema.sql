-- ========================================================
-- SPORTAK PHP + MYSQL SERVER DATABASE SCHEMA
-- Compatible with MySQL 8.0+ / MariaDB 10.4+
-- Charset: utf8mb4 (Full Arabic & Emoji support)
-- ========================================================

CREATE DATABASE IF NOT EXISTS `sportak_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `sportak_db`;

-- 1. USERS (Core authentication & profile)
CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `email` VARCHAR(190) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('trainee', 'captain') NOT NULL DEFAULT 'trainee',
  `name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) DEFAULT NULL,
  `avatar_url` VARCHAR(500) DEFAULT NULL,
  `verified` TINYINT(1) NOT NULL DEFAULT 0,
  `sport` VARCHAR(100) DEFAULT NULL,
  `level` VARCHAR(100) DEFAULT NULL,
  `goal` VARCHAR(150) DEFAULT NULL,
  `age` INT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_verified` (`verified`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. CAPTAINS (Extended coach profile)
CREATE TABLE IF NOT EXISTS `captains` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `title` VARCHAR(200) NOT NULL DEFAULT '',
  `bio` TEXT,
  `category` VARCHAR(100) NOT NULL DEFAULT 'فتنس',
  `tags` JSON DEFAULT NULL,
  `experience_years` VARCHAR(50) NOT NULL DEFAULT '0',
  `achievements` TEXT,
  `rating` DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  `reviews_count` INT NOT NULL DEFAULT 0,
  `trainees_count` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_captains_user` FOREIGN KEY (`id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_captains_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. CAPTAIN CERTIFICATES
CREATE TABLE IF NOT EXISTS `captain_certificates` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `captain_id` CHAR(36) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `file_url` VARCHAR(500) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_cert_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. CAPTAIN RESULTS (Transformations)
CREATE TABLE IF NOT EXISTS `captain_results` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `captain_id` CHAR(36) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `duration` VARCHAR(100) NOT NULL,
  `image_url` VARCHAR(500) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_result_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. PLANS (Captain subscription packages)
CREATE TABLE IF NOT EXISTS `plans` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `captain_id` CHAR(36) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT,
  `price` DECIMAL(10,2) NOT NULL,
  `price_label` VARCHAR(100) DEFAULT NULL,
  `period` VARCHAR(80) NOT NULL DEFAULT 'شهر واحد',
  `popular` TINYINT(1) NOT NULL DEFAULT 0,
  `discount` VARCHAR(80) DEFAULT NULL,
  `features` JSON DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_plans_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE,
  INDEX `idx_plans_captain` (`captain_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. SUBSCRIPTIONS
CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `trainee_id` CHAR(36) NOT NULL,
  `captain_id` CHAR(36) NOT NULL,
  `plan_id` CHAR(36) NOT NULL,
  `status` ENUM('pending', 'active', 'expired', 'cancelled') NOT NULL DEFAULT 'pending',
  `price` DECIMAL(10,2) NOT NULL,
  `period` VARCHAR(80) NOT NULL,
  `start_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `end_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `payment_method` ENUM('vodafone', 'instapay') DEFAULT NULL,
  `receipt_url` VARCHAR(500) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sub_trainee` FOREIGN KEY (`trainee_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sub_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sub_plan` FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON DELETE RESTRICT,
  INDEX `idx_sub_trainee` (`trainee_id`),
  INDEX `idx_sub_captain` (`captain_id`),
  INDEX `idx_sub_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. PAYMENTS
CREATE TABLE IF NOT EXISTS `payments` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `subscription_id` CHAR(36) NOT NULL,
  `trainee_id` CHAR(36) NOT NULL,
  `captain_id` CHAR(36) NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `method` ENUM('vodafone', 'instapay') NOT NULL,
  `account_number` VARCHAR(100) DEFAULT '',
  `instapay_account` VARCHAR(150) DEFAULT '',
  `receipt_url` VARCHAR(500) DEFAULT NULL,
  `status` ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `verified_at` TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT `fk_pay_sub` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pay_trainee` FOREIGN KEY (`trainee_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pay_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE,
  INDEX `idx_pay_sub` (`subscription_id`),
  INDEX `idx_pay_captain` (`captain_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. PROGRAMS
CREATE TABLE IF NOT EXISTS `programs` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `captain_id` CHAR(36) NOT NULL,
  `trainee_id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `description` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_prog_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_prog_trainee` FOREIGN KEY (`trainee_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. WORKOUT DAYS
CREATE TABLE IF NOT EXISTS `workout_days` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `program_id` CHAR(36) NOT NULL,
  `day_key` VARCHAR(30) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `workout_title` VARCHAR(150) DEFAULT NULL,
  `day_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_day_prog` FOREIGN KEY (`program_id`) REFERENCES `programs`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. EXERCISES LIBRARY
CREATE TABLE IF NOT EXISTS `exercises` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `name` VARCHAR(200) NOT NULL,
  `muscle_group` VARCHAR(100) DEFAULT NULL,
  `secondary_muscles` JSON DEFAULT NULL,
  `equipment` VARCHAR(100) DEFAULT NULL,
  `difficulty` VARCHAR(60) DEFAULT NULL,
  `description` TEXT,
  `tips` JSON DEFAULT NULL,
  `variations` JSON DEFAULT NULL,
  `video_url` VARCHAR(500) DEFAULT NULL,
  `rating` DECIMAL(3,2) DEFAULT 5.00,
  `rating_count` INT DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. PROGRAM EXERCISES
CREATE TABLE IF NOT EXISTS `program_exercises` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `workout_day_id` CHAR(36) NOT NULL,
  `exercise_id` CHAR(36) NOT NULL,
  `sets` VARCHAR(50) NOT NULL DEFAULT '3',
  `reps` INT DEFAULT 12,
  `rest_seconds` INT DEFAULT 60,
  `completed` TINYINT(1) NOT NULL DEFAULT 0,
  `order_index` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_pe_day` FOREIGN KEY (`workout_day_id`) REFERENCES `workout_days`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pe_exercise` FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. MEAL PLANS & MEALS
CREATE TABLE IF NOT EXISTS `meal_plans` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `captain_id` CHAR(36) NOT NULL,
  `trainee_id` CHAR(36) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_mp_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mp_trainee` FOREIGN KEY (`trainee_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `meals` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `meal_plan_id` CHAR(36) NOT NULL,
  `day_name` VARCHAR(60) NOT NULL,
  `meal_type` VARCHAR(60) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `calories` INT DEFAULT 0,
  `protein` INT DEFAULT 0,
  `carbs` INT DEFAULT 0,
  `fats` INT DEFAULT 0,
  `items` JSON DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_meals_plan` FOREIGN KEY (`meal_plan_id`) REFERENCES `meal_plans`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. MEASUREMENTS
CREATE TABLE IF NOT EXISTS `measurements` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `trainee_id` CHAR(36) NOT NULL,
  `weight` DECIMAL(5,2) DEFAULT NULL,
  `height` DECIMAL(5,2) DEFAULT NULL,
  `body_fat` DECIMAL(4,2) DEFAULT NULL,
  `chest` DECIMAL(5,2) DEFAULT NULL,
  `waist` DECIMAL(5,2) DEFAULT NULL,
  `arms` DECIMAL(5,2) DEFAULT NULL,
  `thighs` DECIMAL(5,2) DEFAULT NULL,
  `notes` TEXT,
  `logged_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_meas_trainee` FOREIGN KEY (`trainee_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_meas_trainee` (`trainee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. REVIEWS
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `captain_id` CHAR(36) NOT NULL,
  `trainee_id` CHAR(36) NOT NULL,
  `subscription_id` CHAR(36) DEFAULT NULL,
  `rating` TINYINT NOT NULL,
  `comment` TEXT,
  `review_type` VARCHAR(40) NOT NULL DEFAULT 'trainee_to_captain',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_rev_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_trainee` FOREIGN KEY (`trainee_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_sub` FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions`(`id`) ON DELETE SET NULL,
  INDEX `idx_rev_captain` (`captain_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. CONVERSATIONS & MESSAGES
CREATE TABLE IF NOT EXISTS `conversations` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `participant_one` CHAR(36) NOT NULL,
  `participant_two` CHAR(36) NOT NULL,
  `last_message` TEXT,
  `last_message_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_conv_p1` FOREIGN KEY (`participant_one`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conv_p2` FOREIGN KEY (`participant_two`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_participants` (`participant_one`, `participant_two`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `messages` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `conversation_id` CHAR(36) NOT NULL,
  `sender_id` CHAR(36) NOT NULL,
  `text` TEXT NOT NULL,
  `read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_msg_conv` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msg_sender` FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_msg_conv` (`conversation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. FAVORITES
CREATE TABLE IF NOT EXISTS `favorites` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `trainee_id` CHAR(36) NOT NULL,
  `captain_id` CHAR(36) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_fav_trainee` FOREIGN KEY (`trainee_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_captain` FOREIGN KEY (`captain_id`) REFERENCES `captains`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_favorite` (`trainee_id`, `captain_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `user_id` CHAR(36) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `body` TEXT NOT NULL,
  `type` ENUM('info', 'warning', 'success', 'message') NOT NULL DEFAULT 'info',
  `read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_notif_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. ISSUE REPORTS
CREATE TABLE IF NOT EXISTS `issue_reports` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `user_id` CHAR(36) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  `images` JSON DEFAULT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'open',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_report_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. USER SETTINGS
CREATE TABLE IF NOT EXISTS `user_settings` (
  `user_id` CHAR(36) NOT NULL PRIMARY KEY,
  `push_notifications` TINYINT(1) NOT NULL DEFAULT 1,
  `workout_reminders` TINYINT(1) NOT NULL DEFAULT 1,
  `chat_notifications` TINYINT(1) NOT NULL DEFAULT 1,
  `language` VARCHAR(10) NOT NULL DEFAULT 'ar',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_settings_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
