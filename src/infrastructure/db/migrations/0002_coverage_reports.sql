ALTER TABLE `syllabus_topics` ADD `wikipedia_url` text;--> statement-breakpoint
ALTER TABLE `syllabus_topics` ADD `relevant_sections` text;--> statement-breakpoint
ALTER TABLE `syllabus_topics` ADD `why_helpful` text;--> statement-breakpoint
ALTER TABLE `syllabus_topics` ADD `limitations` text;--> statement-breakpoint
ALTER TABLE `syllabus_topics` ADD `recommended_next` text;--> statement-breakpoint
ALTER TABLE `syllabus_topics` ADD `coverage_status` text;--> statement-breakpoint
ALTER TABLE `syllabus_topics` ADD `report_id` text;--> statement-breakpoint
CREATE TABLE `topic_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`topic_id` text NOT NULL,
	`goal_id` text NOT NULL,
	`overview` text NOT NULL,
	`key_concepts` text NOT NULL,
	`practical_relevance` text NOT NULL,
	`limitations` text NOT NULL,
	`follow_up_readings` text NOT NULL,
	`open_questions` text NOT NULL,
	`is_ai_generated` integer NOT NULL,
	`model` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`topic_id`) REFERENCES `syllabus_topics`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action
);
