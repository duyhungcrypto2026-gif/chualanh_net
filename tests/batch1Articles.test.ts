import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { BATCH1_ARTICLES_01_03_BUNDLES } from '../src/data/batch1Articles01to03';
import { createInitialSeedState } from '../src/data/seedData';
import { auditArticleDraft as auditShared } from '../src/shared/articleAudit';
import { auditArticleDraft as auditWorker } from '../src/worker/domain/articleAudit';
import { parseDiagramShortcodes } from '../src/shared/diagramShortcode';
import { generateLlmsTxt, generateSitemapXml } from '../src/modules/seo-geo/domain/generators';

function markdownToAuditHtml(md: string): string {
  return md
    .replace(
      /:::(story|counterpoint|experiment)([^\n]*)\n([\s\S]*?)\n:::/g,
      '<aside class="cl-$1" data-block="$1"><p class="cl-block-label">$2</p>$3</aside>'
    )
    .replace(
      /\| --- \|/g,
      '<table><thead><tr><th>Cột</th></tr></thead><tbody><tr><td>Giá trị</td></tr></tbody></table>'
    );
}

describe('Batch 1 Articles 01–03 (Spec 09, 10, 12 & 13 Compliance)', () => {
  it('passes BOTH shared editorial audit (score 100, 0 blockers, 0 warnings) and strict worker audit (>= 1800 words)', () => {
    const seed = createInitialSeedState();
    const existingCovers = seed.articles
      .filter((a) => Boolean(a.cover_image_url))
      .map((a) => ({ articleId: a.id, title: a.title, url: a.cover_image_url! }));

    expect(BATCH1_ARTICLES_01_03_BUNDLES).toHaveLength(3);

    for (const bundle of BATCH1_ARTICLES_01_03_BUNDLES) {
      const { article, references, articleNumber, seo } = bundle;

      // 1. Shared CMS Audit (with Layer-2 editorial cover lock across all articles)
      const sharedReport = auditShared({
        title: article.title,
        excerpt: article.excerpt,
        geo_direct_answer: article.geo_direct_answer,
        content_markdown: article.content_markdown,
        cover_image_url: article.cover_image_url,
        micro_habit_swap: article.micro_habit_swap,
        currentArticleId: article.id,
        existingCoverUrls: existingCovers,
        healthSensitive: Boolean(article.health_sensitive),
      });

      expect(sharedReport.blockers, `Shared blockers for Art ${articleNumber}`).toEqual([]);
      expect(sharedReport.warnings, `Shared warnings for Art ${articleNumber}`).toEqual([]);
      expect(sharedReport.score, `Shared score for Art ${articleNumber}`).toBe(100);

      // 2. Strict Worker Audit (Spec 13: >= 1800 words, counterpoint, story, experiment, table, diagram, 0 clichés)
      const workerReport = auditWorker({
        articleNumber,
        slug: article.slug,
        title: article.title,
        contentHtml: markdownToAuditHtml(article.content_markdown),
        geoDirectAnswer: article.geo_direct_answer,
        healthSensitive: Boolean(article.health_sensitive),
        references,
      });

      expect(workerReport.passed, `Worker audit passed for Art ${articleNumber}`).toBe(true);
      expect(workerReport.blockers, `Worker blockers for Art ${articleNumber}`).toEqual([]);
      expect(workerReport.warnings, `Worker warnings for Art ${articleNumber}`).toEqual([]);
      expect(workerReport.wordCount, `Word count for Art ${articleNumber}`).toBeGreaterThanOrEqual(
        1800
      );

      // 3. FAQ & References integrity
      expect(seo.faq.length).toBeGreaterThanOrEqual(4);
      expect(references.every((r) => r.verified === false)).toBe(true);
    }
  });

  it('enforces 100% unique 1-1 cover images and valid canonical diagram shortcodes across all seeded articles', () => {
    const seed = createInitialSeedState();
    const coverSet = new Set<string>();
    const diagramSlugs = new Set(seed.diagrams.map((d) => d.slug));

    expect(seed.articles.length).toBeGreaterThanOrEqual(6);

    for (const art of seed.articles) {
      expect(art.cover_image_url, `Missing cover on ${art.slug}`).toBeTruthy();
      expect(coverSet.has(art.cover_image_url!), `Duplicate cover on ${art.slug}`).toBe(false);
      coverSet.add(art.cover_image_url!);

      const shortcodes = parseDiagramShortcodes(art.content_markdown);
      for (const sc of shortcodes) {
        expect(diagramSlugs.has(sc.slug), `Diagram "${sc.slug}" missing for ${art.slug}`).toBe(
          true
        );
      }
    }
  });

  it('exposes Articles 01–03 in sitemap.xml, llms.txt, and D1 migration 0005', () => {
    const seed = createInitialSeedState();
    const sitemap = generateSitemapXml('https://chualanh.net', seed.seoMeta, {
      articles: seed.articles,
      foods: seed.foods,
      herbs: seed.herbs,
      protocols: seed.protocols,
      conditions: seed.conditions,
    });
    const llms = generateLlmsTxt('https://chualanh.net', seed.seoMeta);

    const migrationPath = path.resolve(process.cwd(), 'migrations/0005_batch1_articles_01_03.sql');
    expect(fs.existsSync(migrationPath)).toBe(true);
    const migrationSql = fs.readFileSync(migrationPath, 'utf8');

    for (const bundle of BATCH1_ARTICLES_01_03_BUNDLES) {
      const route = `/bai-viet/${bundle.article.slug}`;
      expect(sitemap).toContain(`https://chualanh.net${route}`);
      expect(llms).toContain(bundle.article.slug);
      expect(migrationSql).toContain(bundle.article.id);
      expect(migrationSql).toContain(bundle.article.slug);
      expect(migrationSql).toContain(bundle.mediaAsset.content_hash!);
    }

    expect(migrationSql).toContain('INSERT OR REPLACE INTO articles');
    expect(migrationSql).toContain('INSERT OR REPLACE INTO seo_geo_metadata');
    expect(migrationSql).toContain('INSERT OR IGNORE INTO r2_media_assets');
    expect(migrationSql).toContain('INSERT OR IGNORE INTO media_usage_log');
    expect(migrationSql).toContain('INSERT INTO search_index_fts');
  });
});
