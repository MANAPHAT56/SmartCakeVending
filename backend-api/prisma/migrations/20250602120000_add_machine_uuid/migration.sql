-- Step 1: add nullable uuid (safe on existing rows)
ALTER TABLE `machines` ADD COLUMN `uuid` CHAR(36) NULL;

-- Step 2: backfill existing machines (MySQL UUID() per row)
UPDATE `machines` SET `uuid` = LOWER(UUID()) WHERE `uuid` IS NULL;

-- Step 3: enforce NOT NULL + unique (run prisma/scripts/backfill-machine-uuid.js first if any row still NULL)
ALTER TABLE `machines` MODIFY `uuid` CHAR(36) NOT NULL;

CREATE UNIQUE INDEX `machines_uuid_key` ON `machines`(`uuid`);
