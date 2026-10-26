CREATE TABLE `audit_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`action` varchar(64) NOT NULL,
	`entityType` varchar(64) NOT NULL,
	`entityId` int,
	`details` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `stock_movements` ADD `sourceType` varchar(64);--> statement-breakpoint
ALTER TABLE `stock_movements` ADD `sourceId` int;--> statement-breakpoint
ALTER TABLE `stock_movements` ADD `operationKey` varchar(128);--> statement-breakpoint
ALTER TABLE `audit_events` ADD CONSTRAINT `audit_events_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;