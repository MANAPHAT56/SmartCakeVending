ALTER TABLE `machines`
  ADD COLUMN `sales_count` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `total_revenue` DECIMAL(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN `last_transaction_at` DATETIME(3) NULL,
  ADD COLUMN `firmware_version` VARCHAR(100) NULL,
  ADD COLUMN `hardware_version` VARCHAR(100) NULL,
  ADD COLUMN `restart_count` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `rssi` INTEGER NULL,
  ADD COLUMN `free_heap` INTEGER NULL,
  ADD COLUMN `uptime_seconds` INTEGER NULL,
  ADD COLUMN `carrier` VARCHAR(100) NULL,
  ADD COLUMN `signal_type` VARCHAR(50) NULL,
  ADD COLUMN `latitude` DECIMAL(10, 7) NULL,
  ADD COLUMN `longitude` DECIMAL(10, 7) NULL,
  ADD COLUMN `province` VARCHAR(100) NULL;

CREATE INDEX `machines_sales_count_idx` ON `machines`(`sales_count`);
CREATE INDEX `machines_total_revenue_idx` ON `machines`(`total_revenue`);
CREATE INDEX `machines_last_transaction_at_idx` ON `machines`(`last_transaction_at`);
