CREATE TABLE `budget_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`allocatedAmount` decimal(10,2) NOT NULL DEFAULT '0',
	`spentAmount` decimal(10,2) NOT NULL DEFAULT '0',
	`color` varchar(20) DEFAULT '#6366f1',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `budget_categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `budget_expenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`categoryId` int,
	`description` varchar(500) NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`vendor` varchar(255),
	`receiptUrl` text,
	`paidAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `budget_expenses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`eventDate` timestamp,
	`location` varchar(500),
	`guestCount` int DEFAULT 0,
	`totalBudget` decimal(10,2) DEFAULT '0',
	`birthdayPersonName` varchar(255),
	`birthdayPersonAge` int,
	`theme` varchar(255),
	`status` enum('planning','confirmed','completed','cancelled') NOT NULL DEFAULT 'planning',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gift_registry` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`itemName` varchar(500) NOT NULL,
	`description` text,
	`category` varchar(100),
	`estimatedPrice` decimal(10,2),
	`productUrl` text,
	`imageUrl` text,
	`priority` enum('low','medium','high') NOT NULL DEFAULT 'medium',
	`status` enum('available','reserved','purchased') NOT NULL DEFAULT 'available',
	`reservedBy` varchar(255),
	`reservedByEmail` varchar(320),
	`notes` text,
	`isAiSuggested` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `gift_registry_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `guests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(320),
	`phone` varchar(50),
	`rsvpStatus` enum('pending','attending','declined','maybe') NOT NULL DEFAULT 'pending',
	`plusOne` boolean DEFAULT false,
	`plusOneName` varchar(255),
	`dietaryRestrictions` text,
	`allergies` text,
	`tableNumber` int,
	`notes` text,
	`invitationSentAt` timestamp,
	`respondedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `guests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `logistics_tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`dueDate` timestamp,
	`assignedTo` varchar(255),
	`category` varchar(100),
	`priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
	`completed` boolean NOT NULL DEFAULT false,
	`completedAt` timestamp,
	`reminderDate` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `logistics_tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`senderId` int,
	`senderName` varchar(255),
	`recipientType` enum('all_guests','specific_guest','vendor','team') NOT NULL DEFAULT 'all_guests',
	`recipientId` int,
	`subject` varchar(500),
	`content` text NOT NULL,
	`messageType` enum('announcement','reminder','invitation','update','direct') NOT NULL DEFAULT 'announcement',
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `party_flow_schedules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`scheduleItems` json NOT NULL,
	`notes` text,
	`isActive` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `party_flow_schedules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `party_themes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`themeName` varchar(255) NOT NULL,
	`description` text,
	`colorPalette` json,
	`decorationSuggestions` json,
	`activitySuggestions` json,
	`foodSuggestions` json,
	`imageUrl` text,
	`isSelected` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `party_themes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`category` varchar(100),
	`contactName` varchar(255),
	`email` varchar(320),
	`phone` varchar(50),
	`website` varchar(500),
	`quoteAmount` decimal(10,2),
	`finalAmount` decimal(10,2),
	`depositAmount` decimal(10,2),
	`depositPaid` boolean DEFAULT false,
	`bookingStatus` enum('researching','contacted','quoted','booked','confirmed','cancelled') NOT NULL DEFAULT 'researching',
	`notes` text,
	`contractUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vendors_id` PRIMARY KEY(`id`)
);
