CREATE TABLE `uploaded_formula_components` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`formulaId` int NOT NULL,
	`componenteId` int NOT NULL,
	`quantidade` decimal(14,3) NOT NULL,
	`perdaPercentual` decimal(7,3) NOT NULL DEFAULT '0',
	`observacao` text,
	CONSTRAINT `uploaded_formula_components_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_formulas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`produtoId` int NOT NULL,
	`versao` varchar(32) NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'rascunho',
	`rendimento` decimal(14,3) NOT NULL,
	`perdaPercentual` decimal(7,3) NOT NULL DEFAULT '0',
	`vigenteDesde` timestamp NOT NULL DEFAULT (now()),
	`observacao` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_formulas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_non_conformities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`inspectionId` int NOT NULL,
	`codigo` varchar(64) NOT NULL,
	`causa` text,
	`acaoCorretiva` text,
	`status` varchar(16) NOT NULL DEFAULT 'aberta',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_non_conformities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_production_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`orderId` int NOT NULL,
	`evento` varchar(16) NOT NULL,
	`quantidade` decimal(14,3),
	`chaveIdempotencia` varchar(128) NOT NULL,
	`observacao` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_production_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_production_events_chaveIdempotencia_unique` UNIQUE(`chaveIdempotencia`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_production_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`codigo` varchar(64) NOT NULL,
	`produtoId` int NOT NULL,
	`formulaId` int,
	`formulaSnapshot` text,
	`status` varchar(16) NOT NULL DEFAULT 'rascunho',
	`quantidadePlanejada` decimal(14,3) NOT NULL,
	`prioridade` int NOT NULL DEFAULT 3,
	`observacao` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uploaded_production_orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_purchase_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`orderId` int NOT NULL,
	`itemId` int NOT NULL,
	`quantidadeSolicitada` decimal(14,3) NOT NULL,
	`quantidadeRecebida` decimal(14,3) NOT NULL DEFAULT '0',
	`custoUnitarioCentavos` int NOT NULL,
	CONSTRAINT `uploaded_purchase_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_purchase_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`codigo` varchar(64) NOT NULL,
	`supplierId` int NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'rascunho',
	`observacao` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_purchase_orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_purchase_receipts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`orderId` int NOT NULL,
	`itemId` int NOT NULL,
	`quantidadeRecebida` decimal(14,3) NOT NULL,
	`chaveIdempotencia` varchar(128) NOT NULL,
	`observacao` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_purchase_receipts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_purchase_receipts_chaveIdempotencia_unique` UNIQUE(`chaveIdempotencia`)
);
--> statement-breakpoint
CREATE TABLE `uploaded_quality_inspections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`productionOrderId` int,
	`purchaseReceiptId` int,
	`itemId` int NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'aberta',
	`criterio` text NOT NULL,
	`resultado` text,
	`quantidadeAmostra` decimal(14,3),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uploaded_quality_inspections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `uploaded_formula_components` ADD CONSTRAINT `uploaded_formula_components_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_formula_components` ADD CONSTRAINT `uploaded_formula_components_formulaId_uploaded_formulas_id_fk` FOREIGN KEY (`formulaId`) REFERENCES `uploaded_formulas`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_formulas` ADD CONSTRAINT `uploaded_formulas_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_non_conformities` ADD CONSTRAINT `uploaded_non_conformities_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_non_conformities` ADD CONSTRAINT `uploaded_non_conformities_inspectionId_uploaded_quality_inspections_id_fk` FOREIGN KEY (`inspectionId`) REFERENCES `uploaded_quality_inspections`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_production_events` ADD CONSTRAINT `uploaded_production_events_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_production_events` ADD CONSTRAINT `uploaded_production_events_orderId_uploaded_production_orders_id_fk` FOREIGN KEY (`orderId`) REFERENCES `uploaded_production_orders`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_production_orders` ADD CONSTRAINT `uploaded_production_orders_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_purchase_items` ADD CONSTRAINT `uploaded_purchase_items_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_purchase_items` ADD CONSTRAINT `uploaded_purchase_items_orderId_uploaded_purchase_orders_id_fk` FOREIGN KEY (`orderId`) REFERENCES `uploaded_purchase_orders`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_purchase_orders` ADD CONSTRAINT `uploaded_purchase_orders_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_purchase_receipts` ADD CONSTRAINT `uploaded_purchase_receipts_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `uploaded_quality_inspections` ADD CONSTRAINT `uploaded_quality_inspections_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;