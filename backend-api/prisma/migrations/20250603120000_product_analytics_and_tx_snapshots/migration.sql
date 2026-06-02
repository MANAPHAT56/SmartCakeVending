-- Product cached analytics
ALTER TABLE `products`
  ADD COLUMN `sales_count` INT NOT NULL DEFAULT 0,
  ADD COLUMN `total_revenue` DECIMAL(12, 2) NOT NULL DEFAULT 0;

CREATE INDEX `products_sales_count_idx` ON `products`(`sales_count`);
CREATE INDEX `products_total_revenue_idx` ON `products`(`total_revenue`);

-- Transaction product snapshots (nullable until backfill)
ALTER TABLE `transactions`
  ADD COLUMN `product_name` VARCHAR(150) NULL,
  ADD COLUMN `product_image_url` VARCHAR(500) NULL,
  ADD COLUMN `unit_price` DECIMAL(10, 2) NULL,
  ADD COLUMN `quantity` INT NOT NULL DEFAULT 1;

CREATE INDEX `transactions_payment_status_idx` ON `transactions`(`payment_status`);
CREATE INDEX `transactions_payment_status_product_id_idx` ON `transactions`(`payment_status`, `product_id`);
