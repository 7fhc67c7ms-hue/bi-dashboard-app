CREATE TABLE `bill_of_material_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`billOfMaterialsId` int NOT NULL,
	`componentProductId` int NOT NULL,
	`quantity` decimal(14,3) NOT NULL,
	`unit` varchar(16) NOT NULL DEFAULT 'UN',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bill_of_material_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bills_of_materials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`productId` int NOT NULL,
	`version` varchar(32) NOT NULL DEFAULT '1',
	`status` enum('rascunho','ativa','encerrada') NOT NULL DEFAULT 'rascunho',
	`yieldQuantity` decimal(14,3) NOT NULL DEFAULT '1',
	`expectedLossPercent` decimal(7,3) NOT NULL DEFAULT '0',
	`validFrom` timestamp,
	`validUntil` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bills_of_materials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cost_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`productionOrderId` int,
	`productId` int,
	`category` enum('material','mao_obra','energia','manutencao','terceiros','indireto','perda','outro') NOT NULL,
	`description` varchar(255) NOT NULL,
	`amount` decimal(14,2) NOT NULL,
	`occurredAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cost_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `production_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`number` varchar(64) NOT NULL,
	`productId` int NOT NULL,
	`billOfMaterialsId` int,
	`status` enum('planejada','reservada','em_producao','pausada','concluida','cancelada') NOT NULL DEFAULT 'planejada',
	`plannedQuantity` decimal(14,3) NOT NULL,
	`producedQuantity` decimal(14,3) NOT NULL DEFAULT '0',
	`rejectedQuantity` decimal(14,3) NOT NULL DEFAULT '0',
	`plannedStartAt` timestamp,
	`plannedEndAt` timestamp,
	`startedAt` timestamp,
	`completedAt` timestamp,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `production_orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `bill_of_material_items` ADD CONSTRAINT `bill_of_material_items_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bill_of_material_items` ADD CONSTRAINT `bill_of_material_items_billOfMaterialsId_bills_of_materials_id_fk` FOREIGN KEY (`billOfMaterialsId`) REFERENCES `bills_of_materials`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bill_of_material_items` ADD CONSTRAINT `bill_of_material_items_componentProductId_products_id_fk` FOREIGN KEY (`componentProductId`) REFERENCES `products`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bills_of_materials` ADD CONSTRAINT `bills_of_materials_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bills_of_materials` ADD CONSTRAINT `bills_of_materials_productId_products_id_fk` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cost_entries` ADD CONSTRAINT `cost_entries_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cost_entries` ADD CONSTRAINT `cost_entries_productionOrderId_production_orders_id_fk` FOREIGN KEY (`productionOrderId`) REFERENCES `production_orders`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cost_entries` ADD CONSTRAINT `cost_entries_productId_products_id_fk` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `production_orders` ADD CONSTRAINT `production_orders_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `production_orders` ADD CONSTRAINT `production_orders_productId_products_id_fk` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `production_orders` ADD CONSTRAINT `production_orders_billOfMaterialsId_bills_of_materials_id_fk` FOREIGN KEY (`billOfMaterialsId`) REFERENCES `bills_of_materials`(`id`) ON DELETE no action ON UPDATE no action;