CREATE TABLE IF NOT EXISTS `page_visits` (
	`visit_date` text NOT NULL,
	`path` text NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`visit_date`, `path`)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_page_visits_date` ON `page_visits` (`visit_date`);
