CREATE TABLE IF NOT EXISTS `uploaded_customer_locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`nome` varchar(255) NOT NULL,
	`cep` varchar(9),
	`cidade` varchar(255),
	`uf` varchar(2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_customer_locations_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_customer_locations_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `uploaded_master_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`nome` varchar(128) NOT NULL,
	`ativo` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_master_categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_master_categories_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `uploaded_master_units` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`codigo` varchar(32) NOT NULL,
	`nome` varchar(64) NOT NULL,
	`casasDecimais` int NOT NULL DEFAULT 0,
	`ativo` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_master_units_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_master_units_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `uploaded_product_prices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tipoPlaca` varchar(255) NOT NULL,
	`custoCompraCentavos` int NOT NULL,
	`precoVendaCentavos` int NOT NULL,
	`vigenteDesde` timestamp NOT NULL DEFAULT (now()),
	`observacao` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_product_prices_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_product_prices_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `uploaded_storage_locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`nome` varchar(128) NOT NULL,
	`tipo` varchar(32) NOT NULL,
	`ativo` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_storage_locations_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_storage_locations_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `uploaded_supplies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`nome` varchar(255) NOT NULL,
	`unidade` varchar(64) NOT NULL,
	`custoUnitarioCentavos` int NOT NULL,
	`observacao` text,
	`ativo` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uploaded_supplies_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_supplies_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `uploaded_supply_consumptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`supplyId` int NOT NULL,
	`periodicidade` varchar(32) NOT NULL,
	`quantidade` decimal(14,3) NOT NULL,
	`custoUnitarioCentavos` int NOT NULL,
	`placasProduzidas` int,
	`referenciaEm` timestamp NOT NULL DEFAULT (now()),
	`observacao` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uploaded_supply_consumptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uploaded_supply_consumptions_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action,
	CONSTRAINT `uploaded_supply_consumptions_supply_fk` FOREIGN KEY (`supplyId`) REFERENCES `uploaded_supplies`(`id`) ON DELETE no action ON UPDATE no action
);
