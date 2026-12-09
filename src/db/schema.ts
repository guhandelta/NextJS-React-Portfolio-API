import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const portfolios = sqliteTable('portfolios', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  company: text('company').notNull(),
  companyWebsite: text('company_website').notNull(),
  location: text('location').notNull(),
  jobTitle: text('job_title').notNull(),
  description: text('description').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  userId: text('user_id').notNull(),
  createdAt: text('created_at').notNull(),
});

export const blogs = sqliteTable('blogs', {
  id: text('id').primaryKey(),
  slug: text('slug').unique(),
  title: text('title').notNull(),
  subTitle: text('sub_title').notNull(),
  content: text('content').notNull(),
  userId: text('user_id').notNull(),
  status: text('status', { enum: ['draft', 'published', 'deleted'] })
    .notNull()
    .default('draft'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export type Portfolio = typeof portfolios.$inferSelect;
export type NewPortfolio = typeof portfolios.$inferInsert;
export type Blog = typeof blogs.$inferSelect;
export type NewBlog = typeof blogs.$inferInsert;
