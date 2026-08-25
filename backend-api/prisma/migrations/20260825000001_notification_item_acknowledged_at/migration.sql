ALTER TABLE `notification_items`
  ADD COLUMN `acknowledged_at` DATETIME(3) NULL,
  ADD COLUMN `acknowledged_by_id` INTEGER NULL;

ALTER TABLE `notification_activities`
  MODIFY `action` ENUM('TRIGGERED', 'ACKNOWLEDGED', 'RESOLVED', 'FORCE_RESOLVED') NOT NULL;

CREATE INDEX `notification_items_notification_id_status_acknowledged_at_idx`
  ON `notification_items`(`notification_id`, `status`, `acknowledged_at`);

CREATE INDEX `notification_items_acknowledged_by_id_idx`
  ON `notification_items`(`acknowledged_by_id`);

ALTER TABLE `notification_items`
  ADD CONSTRAINT `notification_items_acknowledged_by_id_fkey`
  FOREIGN KEY (`acknowledged_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
