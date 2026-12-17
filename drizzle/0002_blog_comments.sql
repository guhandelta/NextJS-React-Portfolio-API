CREATE TABLE IF NOT EXISTS `blog_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`blog_id` text NOT NULL,
	`user_id` text NOT NULL,
	`author_name` text NOT NULL,
	`author_picture` text DEFAULT '' NOT NULL,
	`content` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_blog_comments_blog_id_created_at` ON `blog_comments` (`blog_id`, `created_at`);
