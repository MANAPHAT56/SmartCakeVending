ALTER TABLE `machines`
  ADD COLUMN `is_deleted` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `deleted_at` DATETIME(3) NULL;

CREATE INDEX `machines_is_deleted_idx` ON `machines`(`is_deleted`);
CREATE INDEX `machines_status_idx` ON `machines`(`status`);
CREATE INDEX `machines_connection_status_idx` ON `machines`(`connection_status`);
CREATE INDEX `machines_province_idx` ON `machines`(`province`);
CREATE INDEX `machines_name_idx` ON `machines`(`name`);
CREATE INDEX `machines_created_at_idx` ON `machines`(`created_at`);
