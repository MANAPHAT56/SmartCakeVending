CREATE TABLE `mobile_sessions` (
  `id` CHAR(36) NOT NULL,
  `secret` VARCHAR(96) NOT NULL,
  `kiosk_id` INTEGER NOT NULL,
  `transaction_id` INTEGER NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `completed_at` DATETIME(3) NULL,
  `invalidated_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,

  UNIQUE INDEX `mobile_sessions_secret_key`(`secret`),
  UNIQUE INDEX `mobile_sessions_transaction_id_key`(`transaction_id`),
  INDEX `mobile_sessions_kiosk_id_idx`(`kiosk_id`),
  INDEX `mobile_sessions_transaction_id_idx`(`transaction_id`),
  INDEX `mobile_sessions_expires_at_idx`(`expires_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
