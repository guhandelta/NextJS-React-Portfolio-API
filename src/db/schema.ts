import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export interface ProfileTrack {
  title: string;
  summary: string;
  skills: string[];
}

export interface NowItem {
  category: 'building' | 'learning' | 'filming' | 'exploring';
  label: string;
  detail: string;
  url?: string;
}

export interface SocialLink {
  label: string;
  url: string;
  handle?: string;
}

/** Work experience and project entries powering the portfolio timeline. */
export const portfolios = sqliteTable('portfolios', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  company: text('company').notNull(),
  companyWebsite: text('company_website').notNull(),
  location: text('location').notNull(),
  jobTitle: text('job_title').notNull(),
  description: text('description').notNull(),
  summary: text('summary'),
  highlights: text('highlights', { mode: 'json' }).$type<string[]>().notNull().default([]),
  techStack: text('tech_stack', { mode: 'json' }).$type<string[]>().notNull().default([]),
  relatedVideoIds: text('related_video_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  userId: text('user_id').notNull(),
  createdAt: text('created_at').notNull(),
});

/** Blog posts; nullable unique `slug` mirrors MongoDB's sparse unique index for unpublished drafts. */
export const blogs = sqliteTable('blogs', {
  id: text('id').primaryKey(),
  slug: text('slug').unique(),
  title: text('title').notNull(),
  subTitle: text('sub_title').notNull(),
  content: text('content').notNull(),
  tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
  relatedVideoIds: text('related_video_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
  userId: text('user_id').notNull(),
  status: text('status', { enum: ['draft', 'published', 'deleted'] })
    .notNull()
    .default('draft'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/** Singleton (`id = 'default'`) profile powering the About Me hero, tracks, and `/now` section. */
export const siteProfile = sqliteTable('site_profile', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  headline: text('headline').notNull(),
  subheadline: text('subheadline').notNull(),
  bio: text('bio').notNull(),
  tracks: text('tracks', { mode: 'json' }).$type<ProfileTrack[]>().notNull().default([]),
  nowItems: text('now_items', { mode: 'json' }).$type<NowItem[]>().notNull().default([]),
  socials: text('socials', { mode: 'json' }).$type<SocialLink[]>().notNull().default([]),
  openTo: text('open_to'),
  updatedAt: text('updated_at').notNull(),
});

/** Interactive UI & Python playground showcases replacing the legacy static image gallery. */
export const playgroundDemos = sqliteTable('playground_demos', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category', { enum: ['ui', 'python', 'fullstack', 'animation'] }).notNull(),
  summary: text('summary').notNull(),
  techStack: text('tech_stack', { mode: 'json' }).$type<string[]>().notNull().default([]),
  demoUrl: text('demo_url'),
  codeUrl: text('code_url'),
  videoId: text('video_id'),
  previewMediaUrl: text('preview_media_url'),
  featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/** Reader comments on published blog posts (any authenticated Auth0 user can post; author or admin can delete). */
export const blogComments = sqliteTable('blog_comments', {
  id: text('id').primaryKey(),
  blogId: text('blog_id').notNull(),
  userId: text('user_id').notNull(),
  authorName: text('author_name').notNull(),
  authorPicture: text('author_picture').notNull().default(''),
  content: text('content').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/** Daily aggregated public page-visit counts powering `/admin` analytics. */
export const pageVisits = sqliteTable(
  'page_visits',
  {
    visitDate: text('visit_date').notNull(),
    path: text('path').notNull(),
    count: integer('count').notNull().default(0),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.visitDate, table.path] }),
  })
);

export type Portfolio = typeof portfolios.$inferSelect;
export type NewPortfolio = typeof portfolios.$inferInsert;
export type Blog = typeof blogs.$inferSelect;
export type NewBlog = typeof blogs.$inferInsert;
export type BlogComment = typeof blogComments.$inferSelect;
export type PageVisit = typeof pageVisits.$inferSelect;
export type SiteProfile = typeof siteProfile.$inferSelect;
export type PlaygroundDemo = typeof playgroundDemos.$inferSelect;
