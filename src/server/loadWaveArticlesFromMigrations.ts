import fs from 'fs';
import path from 'path';
import type { SeedDatabaseState } from '../data/seedData.ts';
import type { Article, SeoGeoMetadata } from '../shared/types.ts';
import { isArticleCtaLocked } from '../shared/ymyl.ts';

const CATEGORY_LABELS: Record<string, string> = {
  'cat-triet-ly': 'Nền tảng triết lý',
  'cat-thuc-duong': 'Thực dưỡng hiện đại',
  'cat-thuc-pham': 'Thực phẩm quân bình',
  'cat-nhip-sinh-hoc': 'Nhịp sinh học & Thói quen',
  'cat-benh-ly': 'Bệnh lý tham khảo (YMYL)',
  'cat-duoc-thao': 'Dược thảo Úc tham khảo',
};

function parseSqlValuesTuple(raw: string): Array<string | number | null> {
  const values: Array<string | number | null> = [];
  let i = 0;
  const n = raw.length;
  while (i < n) {
    while (i < n && /[\s,]/.test(raw[i])) i++;
    if (i >= n) break;
    if (raw[i] === "'") {
      i++;
      let s = '';
      while (i < n) {
        if (raw[i] === "'") {
          if (raw[i + 1] === "'") {
            s += "'";
            i += 2;
          } else {
            i++;
            break;
          }
        } else {
          s += raw[i++];
        }
      }
      values.push(s);
    } else {
      const start = i;
      while (i < n && raw[i] !== ',') i++;
      const token = raw.slice(start, i).trim();
      if (token.toUpperCase() === 'NULL') values.push(null);
      else if (/^-?\d+(\.\d+)?$/.test(token)) values.push(Number(token));
      else values.push(token);
    }
  }
  return values;
}

function safeJson<T>(raw: unknown, fallback: T): T {
  try {
    return JSON.parse(String(raw ?? '')) as T;
  } catch {
    return fallback;
  }
}

/**
 * Node-only local dev loader that hydrates Wave 1 & Wave 2 articles (04-72)
 * from migrations/0007..0019 into server.ts in-memory state without bloating
 * the browser client bundle or Cloudflare Worker script.
 */
export function loadWaveArticlesFromMigrations(
  db: Pick<SeedDatabaseState, 'articles' | 'seoMeta'>
): number {
  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  if (!fs.existsSync(migrationsDir)) return 0;

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => /^00(?:0[7-9]|1\d)_wave[12]_articles_.*\.sql$/.test(f))
    .sort();

  const existingArticleSlugs = new Set(db.articles.map((a) => a.slug));
  const existingSeoRoutes = new Set(db.seoMeta.map((s) => s.route_path));
  let added = 0;

  const articlePrefix =
    'INSERT OR REPLACE INTO articles (id, slug, title, title_unsigned, category_id, author_id, status, excerpt, geo_direct_answer, content_markdown, micro_habit_swap_json, reading_time_min, cover_image_url, cta_slug, ymyl_verified, health_sensitive, published_at, reviewed_by_note, source_ku_codes_json, updated_at) VALUES (';
  const seoPrefix =
    'INSERT OR REPLACE INTO seo_geo_metadata (id, entity_type, entity_slug, route_path, meta_title, meta_description, geo_direct_answer, schema_type, faq_json, llms_txt_priority, is_indexable, updated_at) VALUES (';

  for (const file of files) {
    const content = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    // Statements are split cleanly by ');\n' since generated INSERTs never contain ');\n' inside values
    const lines = content.split(/\);\r?\n/);

    for (const chunk of lines) {
      const trimmed = chunk.trim();
      if (trimmed.startsWith(articlePrefix)) {
        const tuple = trimmed.slice(articlePrefix.length);
        const v = parseSqlValuesTuple(tuple);
        if (v.length < 20) continue;
        const slug = String(v[1] || '');
        if (!slug || existingArticleSlugs.has(slug)) continue;

        const categoryId = String(v[4] || 'cat-thuc-duong');
        const body = String(v[9] || '');
        const locked = isArticleCtaLocked({ slug, content_markdown: body });

        const article: Article = {
          id: String(v[0]),
          slug,
          title: String(v[2] || ''),
          title_unsigned: String(v[3] || ''),
          category_id: categoryId,
          category_name: CATEGORY_LABELS[categoryId] || 'Thực dưỡng hiện đại',
          author_name: 'Ban Biên Tập chualanh.net',
          status: String(v[6] || 'published') as Article['status'],
          excerpt: String(v[7] || ''),
          geo_direct_answer: String(v[8] || ''),
          content_markdown: body,
          micro_habit_swap: safeJson(v[10], {
            before: '',
            after: '',
            impact: '',
            timeNeeded: '7 ngày',
          }),
          reading_time_min: Number(v[11] || 8),
          cover_image_url: v[12] ? String(v[12]) : null,
          cta_slug: locked ? null : v[13] ? String(v[13]) : null,
          ymyl_verified: Number(v[14] ?? 1) === 1,
          health_sensitive: Number(v[15] ?? 0) === 1,
          published_at: String(v[16] || '2026-12-24T09:00:00Z'),
          reviewed_by_note: v[17] ? String(v[17]) : null,
          source_ku_codes: safeJson<string[]>(v[18], []),
          updated_at: String(v[19] || '2026-12-24T09:00:00Z'),
        };

        db.articles.push(article);
        existingArticleSlugs.add(slug);
        added++;
      } else if (trimmed.startsWith(seoPrefix)) {
        const tuple = trimmed.slice(seoPrefix.length);
        const v = parseSqlValuesTuple(tuple);
        if (v.length < 12) continue;
        const routePath = String(v[3] || '');
        if (!routePath || existingSeoRoutes.has(routePath)) continue;

        const seo: SeoGeoMetadata = {
          id: String(v[0]),
          entity_type: String(v[1] || 'article'),
          entity_slug: String(v[2] || ''),
          route_path: routePath,
          meta_title: String(v[4] || ''),
          meta_description: String(v[5] || ''),
          geo_direct_answer: String(v[6] || ''),
          schema_type: String(v[7] || 'Article'),
          faq: safeJson(v[8], []),
          llms_txt_priority: Number(v[9] || 85),
          is_indexable: Number(v[10] ?? 1) === 1,
          updated_at: String(v[11] || '2026-12-24T09:00:00Z'),
        };
        db.seoMeta.push(seo);
        existingSeoRoutes.add(routePath);
      }
    }
  }

  return added;
}
