CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`organizer` text NOT NULL,
	`description` text NOT NULL,
	`event_date` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`timezone` text NOT NULL,
	`venue` text NOT NULL,
	`address` text NOT NULL,
	`arrival_notes` text NOT NULL,
	`capacity` integer NOT NULL,
	`registration_open` integer DEFAULT true NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`ticket_id` text NOT NULL,
	`qr_token` text NOT NULL,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`organization` text,
	`dietary_notes` text,
	`registered_at` text NOT NULL,
	`checked_in_at` text,
	`checked_in_by` text,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `registrations_ticket_id_idx` ON `registrations` (`ticket_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `registrations_qr_token_idx` ON `registrations` (`qr_token`);--> statement-breakpoint
CREATE UNIQUE INDEX `registrations_event_email_idx` ON `registrations` (`event_id`,`email`);