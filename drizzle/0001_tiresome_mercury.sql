CREATE TABLE `playground_demos` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`summary` text NOT NULL,
	`tech_stack` text DEFAULT '[]' NOT NULL,
	`demo_url` text,
	`code_url` text,
	`video_id` text,
	`preview_media_url` text,
	`featured` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `playground_demos_slug_unique` ON `playground_demos` (`slug`);--> statement-breakpoint
CREATE TABLE `site_profile` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`headline` text NOT NULL,
	`subheadline` text NOT NULL,
	`bio` text NOT NULL,
	`tracks` text DEFAULT '[]' NOT NULL,
	`now_items` text DEFAULT '[]' NOT NULL,
	`socials` text DEFAULT '[]' NOT NULL,
	`open_to` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `blogs` ADD `tags` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `blogs` ADD `related_video_ids` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `portfolios` ADD `summary` text;--> statement-breakpoint
ALTER TABLE `portfolios` ADD `highlights` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `portfolios` ADD `tech_stack` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `portfolios` ADD `related_video_ids` text DEFAULT '[]' NOT NULL;