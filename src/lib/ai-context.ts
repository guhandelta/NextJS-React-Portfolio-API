import { asc, desc, eq } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '../db/schema';
import { fetchChannelVideos } from '../routes/videos';
import type { EnvBindings } from '../types';

export interface CitationItem {
  type: 'portfolio' | 'blog' | 'playground' | 'video';
  id: string;
  title: string;
  url?: string;
}

export interface GroundedPortfolioContext {
  promptContext: string;
  citations: CitationItem[];
  allTechStack: string[];
}

/**
 * Aggregates live D1 records (profile, portfolios, published blogs, playground demos)
 * and KV-cached @guhandelta YouTube videos into a bounded grounding prompt and citation list.
 */
export async function buildPortfolioContext(
  db: DrizzleD1Database<typeof schema>,
  env: EnvBindings
): Promise<GroundedPortfolioContext> {
  const [profileRows, portfolioRows, blogRows, demoRows, videoFeed] = await Promise.all([
    db.select().from(schema.siteProfile).where(eq(schema.siteProfile.id, 'default')).limit(1),
    db
      .select()
      .from(schema.portfolios)
      .orderBy(desc(schema.portfolios.startDate), desc(schema.portfolios.createdAt)),
    db
      .select()
      .from(schema.blogs)
      .where(eq(schema.blogs.status, 'published'))
      .orderBy(desc(schema.blogs.createdAt))
      .limit(10),
    db
      .select()
      .from(schema.playgroundDemos)
      .orderBy(asc(schema.playgroundDemos.sortOrder))
      .limit(10),
    fetchChannelVideos(env),
  ]);

  const profile = profileRows[0];
  const citations: CitationItem[] = [];
  const techSet = new Set<string>();
  const sections: string[] = [];

  if (profile) {
    sections.push(
      [
        `# Profile: ${profile.name}`,
        `Headline: ${profile.headline}`,
        `Subheadline: ${profile.subheadline}`,
        `Bio: ${profile.bio}`,
        profile.openTo ? `Open to: ${profile.openTo}` : '',
        profile.nowItems.length > 0
          ? `Currently: ${profile.nowItems.map((n) => `[${n.category}] ${n.label}: ${n.detail}`).join(' | ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    );

    for (const track of profile.tracks) {
      for (const skill of track.skills) techSet.add(skill);
    }
  }

  if (portfolioRows.length > 0) {
    const lines = portfolioRows.map((p) => {
      for (const tech of p.techStack) techSet.add(tech);
      citations.push({
        type: 'portfolio',
        id: p.id,
        title: `${p.jobTitle} at ${p.company}`,
        url: p.companyWebsite || undefined,
      });
      const detail = p.summary || p.description.slice(0, 220);
      const stack = p.techStack.length > 0 ? ` [${p.techStack.join(', ')}]` : '';
      return `- (${p.startDate} to ${p.endDate ?? 'Present'}) ${p.jobTitle} at ${p.company} (${p.location}): ${detail}${stack}`;
    });
    sections.push(`# Work Experience\n${lines.join('\n')}`);
  }

  if (blogRows.length > 0) {
    const lines = blogRows.map((b) => {
      citations.push({
        type: 'blog',
        id: b.slug ?? b.id,
        title: b.title,
      });
      return `- ${b.title} (${b.subTitle}) [tags: ${b.tags.join(', ')}]`;
    });
    sections.push(`# Published Blogs\n${lines.join('\n')}`);
  }

  if (demoRows.length > 0) {
    const lines = demoRows.map((d) => {
      for (const tech of d.techStack) techSet.add(tech);
      citations.push({
        type: 'playground',
        id: d.slug,
        title: d.title,
        url: d.demoUrl ?? d.codeUrl ?? undefined,
      });
      return `- ${d.title} (${d.category}): ${d.summary} [${d.techStack.join(', ')}]`;
    });
    sections.push(`# Interactive Playground Demos\n${lines.join('\n')}`);
  }

  if (videoFeed.videos.length > 0) {
    const lines = videoFeed.videos.slice(0, 8).map((v) => {
      citations.push({
        type: 'video',
        id: v.videoId,
        title: v.title,
        url: v.url,
      });
      return `- "${v.title}" (${v.url}) [topics: ${v.tags.join(', ')}]`;
    });
    sections.push(`# YouTube Videos (@guhandelta)\n${lines.join('\n')}`);
  }

  return {
    // Cap prompt context so future portfolio growth never overflows the LLM context window
    promptContext: sections.join('\n\n').slice(0, 12_000),
    citations,
    allTechStack: [...techSet],
  };
}
