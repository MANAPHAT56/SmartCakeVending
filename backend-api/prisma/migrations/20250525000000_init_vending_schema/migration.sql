-- CreateTable: machines
CREATE TABLE `machines` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,

    `name` VARCHAR(100) NOT NULL,

    `location` VARCHAR(255) NOT NULL,

    -- Admin-controlled status
    `status`
      ENUM(
        'ACTIVE',
        'INACTIVE',
        'MAINTENANCE'
      )
      NOT NULL
      DEFAULT 'ACTIVE',

    -- System-controlled connection status
    `connection_status`
      ENUM(
        'ONLINE',
        'STALE',
        'OFFLINE'
      )
      NOT NULL
      DEFAULT 'OFFLINE',

    -- Realtime machine state
    `operational_state`
      ENUM(
        'IDLE',
        'PAYMENT_PENDING',
        'DISPENSING',
        'DOOR_OPEN',
        'ERROR'
      )
      NOT NULL
      DEFAULT 'IDLE',

    -- Heartbeat timestamp
    `last_seen_at` DATETIME(3) NULL,

    `created_at`
      DATETIME(3)
      NOT NULL
      DEFAULT CURRENT_TIMESTAMP(3),

    `updated_at`
      DATETIME(3)
      NOT NULL,

    PRIMARY KEY (`id`)
)
DEFAULT CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
-- CreateTable: products
CREATE TABLE `products` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `price` DECIMAL(10, 2) NOT NULL,
    `image_url` VARCHAR(500) NULL,
    `description` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: slots
CREATE TABLE `slots` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `machine_id` INTEGER NOT NULL,
    `slot_number` INTEGER NOT NULL,
    `product_id` INTEGER NULL,
    `stock_quantity` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `slots_machine_id_idx`(`machine_id`),
    INDEX `slots_product_id_idx`(`product_id`),
    UNIQUE INDEX `slots_machine_id_slot_number_key`(`machine_id`, `slot_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: transactions
CREATE TABLE `transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `machine_id` INTEGER NOT NULL,
    `slot_number` INTEGER NOT NULL,
    `product_id` INTEGER NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `payment_status` ENUM('PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `stripe_payment_intent_id` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `transactions_machine_id_idx`(`machine_id`),
    INDEX `transactions_stripe_payment_intent_id_idx`(`stripe_payment_intent_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- CreateTable: users
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(255) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- AddForeignKey
ALTER TABLE `slots` ADD CONSTRAINT `slots_machine_id_fkey` FOREIGN KEY (`machine_id`) REFERENCES `machines`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `slots` ADD CONSTRAINT `slots_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `transactions` ADD CONSTRAINT `transactions_machine_id_fkey` FOREIGN KEY (`machine_id`) REFERENCES `machines`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `transactions` ADD CONSTRAINT `transactions_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
-- CreateTable: notifications
CREATE TABLE `notifications` (
    `id`          INTEGER NOT NULL AUTO_INCREMENT,
    `type`        ENUM('OUT_OF_STOCK', 'DOOR_OPEN', 'ERROR') NOT NULL,
    `machine_id`  INTEGER NOT NULL,
    `title`       VARCHAR(255) NOT NULL,
    `message`     TEXT NOT NULL,
    `is_read`     BOOLEAN NOT NULL DEFAULT false,
    `resolved_at` DATETIME(3) NULL,
    `created_at`  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at`  DATETIME(3) NOT NULL,

    INDEX `notifications_machine_id_idx`(`machine_id`),
    INDEX `notifications_type_idx`(`type`),
    INDEX `notifications_is_read_idx`(`is_read`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: notification_items
CREATE TABLE `notification_items` (
    `id`              INTEGER NOT NULL AUTO_INCREMENT,
    `notification_id` INTEGER NOT NULL,
    `slot_number`     INTEGER NULL,
    `product_name`    VARCHAR(150) NULL,
    `detail`          TEXT NULL,
    `created_at`      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notification_items_notification_id_idx`(`notification_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notifications`
    ADD CONSTRAINT `notifications_machine_id_fkey`
    FOREIGN KEY (`machine_id`) REFERENCES `machines`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `notification_items`
    ADD CONSTRAINT `notification_items_notification_id_fkey`
    FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;