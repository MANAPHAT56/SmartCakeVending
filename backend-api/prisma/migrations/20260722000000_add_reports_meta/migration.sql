-- CreateTable
CREATE TABLE `stripe_payouts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stripe_payout_id` VARCHAR(255) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `currency` VARCHAR(10) NOT NULL,
    `arrival_date` DATE NOT NULL,
    `status` VARCHAR(50) NOT NULL,
    `method` VARCHAR(50) NOT NULL,
    `created_at_stripe` DATETIME(3) NOT NULL,
    `synced_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `stripe_payouts_stripe_payout_id_key`(`stripe_payout_id`),
    INDEX `stripe_payouts_arrival_date_idx`(`arrival_date`),
    INDEX `stripe_payouts_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reports_meta` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `report_type` VARCHAR(100) NOT NULL,
    `drive_file_id` VARCHAR(100) NOT NULL,
    `generated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `reports_meta_report_type_idx`(`report_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
