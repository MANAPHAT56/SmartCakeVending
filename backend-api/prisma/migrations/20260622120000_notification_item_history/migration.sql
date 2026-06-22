-- Add item-level notification state and append-only activity history.
ALTER TABLE `notifications`
  ADD COLUMN `active_dedup_key` VARCHAR(80) NULL;

ALTER TABLE `notification_items`
  ADD COLUMN `status` ENUM('ACTIVE', 'RESOLVED') NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN `resolved_at` DATETIME(3) NULL,
  ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

CREATE TABLE `notification_activities` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `notification_id` INTEGER NOT NULL,
  `action` ENUM('TRIGGERED', 'RESOLVED', 'FORCE_RESOLVED') NOT NULL,
  `slot_number` INTEGER NULL,
  `detail` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  INDEX `notification_activities_notification_id_idx`(`notification_id`),
  INDEX `notification_activities_action_idx`(`action`),
  INDEX `notification_activities_created_at_idx`(`created_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `notification_activities`
  ADD CONSTRAINT `notification_activities_notification_id_fkey`
  FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

UPDATE `notification_items` ni
JOIN `notifications` n ON n.`id` = ni.`notification_id`
SET
  ni.`status` = 'RESOLVED',
  ni.`resolved_at` = n.`resolved_at`,
  ni.`updated_at` = COALESCE(n.`resolved_at`, ni.`created_at`)
WHERE n.`resolved_at` IS NOT NULL;

UPDATE `notifications` n
JOIN (
  SELECT MAX(`id`) AS `id`
  FROM `notifications`
  WHERE `resolved_at` IS NULL
  GROUP BY `machine_id`, `type`
) latest ON latest.`id` = n.`id`
SET n.`active_dedup_key` = CONCAT(n.`machine_id`, ':', n.`type`);

ALTER TABLE `notifications`
  ADD UNIQUE INDEX `notifications_active_dedup_key_key`(`active_dedup_key`);

CREATE INDEX `notifications_resolved_at_idx` ON `notifications`(`resolved_at`);
CREATE INDEX `notification_items_notification_id_status_idx` ON `notification_items`(`notification_id`, `status`);

ALTER TABLE `admin_logs`
  MODIFY `action` ENUM(
    'MACHINE_STATUS_UPDATED',
    'MACHINE_REGISTER_REQUESTED',
    'MACHINE_REGISTER_APPROVED',
    'MACHINE_REGISTER_REJECTED',
    'SLOT_OPENED',
    'SLOT_UPDATED',
    'NOTIFICATION_FORCE_RESOLVED',
    'PRODUCT_CREATED',
    'PRODUCT_UPDATED',
    'PRODUCT_DELETED',
    'PRODUCT_RESTORED'
  ) NOT NULL;
