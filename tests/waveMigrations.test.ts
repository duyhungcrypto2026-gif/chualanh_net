import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { createInitialSeedState } from '../src/data/seedData';
import { loadWaveArticlesFromMigrations } from '../src/server/loadWaveArticlesFromMigrations';
import { isArticleCtaLocked } from '../src/shared/ymyl';

describe('Wave 1 & Wave 2 D1 Migrations (0007–0019) & High-Toxicity CTA Locks', () => {
  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  const waveFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => /^00(?:0[7-9]|1\d)_wave[12]_articles_.*\.sql$/.test(f))
    .sort();

  it('ships 13 clean Cloudflare D1 migration files (0007–0019) with zero SQL comments, CTEs, transactions, or relative media paths', () => {
    expect(waveFiles).toHaveLength(13);
    for (const file of waveFiles) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      expect(sql, `SQL -- comment line in ${file}`).not.toMatch(/^\s*--/m);
      expect(sql, `CTE WITH clause in ${file}`).not.toMatch(/\bWITH\s+\w+\s+AS\s*\(/i);
      expect(sql.toUpperCase(), `BEGIN TRANSACTION in ${file}`).not.toContain('BEGIN TRANSACTION');
      expect(sql, `Unresolved ../media/ in ${file}`).not.toContain('../media/');
    }
  });

  it('hydrates all 69 new Wave 1 & Wave 2 articles (04–72) cleanly and hard-locks CTAs on Articles 35 and 67', () => {
    const db = createInitialSeedState();
    const added = loadWaveArticlesFromMigrations(db);
    expect(added).toBe(69);

    const art35 = db.articles.find(
      (a) => a.slug === 'canh-bao-an-toan-hat-mo-dang-uc-apricot-kernel-va-amygdalin'
    );
    const art67 = db.articles.find(
      (a) => a.slug === 'canh-bao-doc-tinh-gan-than-aristolochic-acid-va-pyrrolizidine'
    );
    const art37 = db.articles.find(
      (a) => a.slug === 'he-than-kinh-thuc-vat-co-che-tu-phuc-hoi-khi-an-toan'
    );

    expect(art35).toBeTruthy();
    expect(art67).toBeTruthy();
    expect(art37).toBeTruthy();

    expect(isArticleCtaLocked(art35!)).toBe(true);
    expect(art35!.cta_slug).toBeNull();
    expect(art35!.health_sensitive).toBe(true);

    expect(isArticleCtaLocked(art67!)).toBe(true);
    expect(art67!.cta_slug).toBeNull();
    expect(art67!.health_sensitive).toBe(true);

    expect(isArticleCtaLocked(art37!)).toBe(false);
    expect(art37!.cover_image_url).toBe('https://media.chualanh.net/articles/37/cover-37.webp');
  });
});
