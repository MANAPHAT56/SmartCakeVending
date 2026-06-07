ALTER TABLE `machines`
  ADD COLUMN `kiosk_secret` VARCHAR(64) NULL,
  ADD COLUMN `registration_status` ENUM('REGISTERED', 'UNREGISTERED') NOT NULL DEFAULT 'UNREGISTERED';

CREATE UNIQUE INDEX `machines_kiosk_secret_key` ON `machines`(`kiosk_secret`);
CREATE INDEX `machines_registration_status_idx` ON `machines`(`registration_status`);

CREATE TABLE `machine_registration_codes` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50) NOT NULL,
  `status` ENUM('ACTIVE', 'USED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
  `expires_at` DATETIME(3) NOT NULL,
  `used_at` DATETIME(3) NULL,
  `created_by_id` INTEGER NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `machine_registration_codes_code_key`(`code`),
  INDEX `machine_registration_codes_status_idx`(`status`),
  INDEX `machine_registration_codes_expires_at_idx`(`expires_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `machine_registration_requests` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `machine_id` INTEGER NOT NULL,
  `code_id` INTEGER NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `machine_name` VARCHAR(100) NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `province` VARCHAR(100) NULL,
  `latitude` DECIMAL(10, 7) NULL,
  `longitude` DECIMAL(10, 7) NULL,
  `requested_by` VARCHAR(255) NULL,
  `reviewed_by_id` INTEGER NULL,
  `reviewed_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

  INDEX `machine_registration_requests_machine_id_idx`(`machine_id`),
  INDEX `machine_registration_requests_code_id_idx`(`code_id`),
  INDEX `machine_registration_requests_status_idx`(`status`),
  INDEX `machine_registration_requests_created_at_idx`(`created_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `machine_registration_codes`
  ADD CONSTRAINT `machine_registration_codes_created_by_id_fkey`
  FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `machine_registration_requests`
  ADD CONSTRAINT `machine_registration_requests_machine_id_fkey`
  FOREIGN KEY (`machine_id`) REFERENCES `machines`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `machine_registration_requests_code_id_fkey`
  FOREIGN KEY (`code_id`) REFERENCES `machine_registration_codes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `machine_registration_requests_reviewed_by_id_fkey`
  FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
