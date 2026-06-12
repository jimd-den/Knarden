CREATE TABLE `syllabus_topics` (
	`id` text PRIMARY KEY NOT NULL,
	`goal_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`ord` integer NOT NULL,
	`role` text NOT NULL,
	`wikipedia_title` text NOT NULL,
	`source_id` text,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action
);
