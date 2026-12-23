import { describe, expect, it } from 'vitest';
import { CANONICAL_DIAGRAMS_18 } from '../src/web/shared/diagrams/canonicalDiagrams';
import {
  EDITORIAL_PILLARS_5,
  EDITORIAL_TEMPLATES_V2,
  EDITORIAL_TOPICS_36_JOBS,
  EXPANDED_GLOSSARY_V2,
} from '../src/data/editorialTopics36';
import { isSafeSvgMarkup } from '../src/shared/diagramShortcode';
import { computeSha256Hex } from '../src/modules/media-r2/domain/mediaRules';
import { auditArticleDraft } from '../src/shared/articleAudit';
import { createInitialSeedState } from '../src/data/seedData';

describe('v2.0 Standardization: 18 Canonical SVG Diagrams, 36 Strategic Topics & Media Dedup', () => {
  it('provides all 18 canonical Zen-Botanical SVG diagrams passing XSS safety & <= 25KB', () => {
    expect(CANONICAL_DIAGRAMS_18).toHaveLength(18);
    const slugs = new Set(CANONICAL_DIAGRAMS_18.map((d) => d.slug));
    expect(slugs.size).toBe(18);
    expect(slugs.has('dia-4-goc-nhin')).toBe(true);
    expect(slugs.has('dia-canh-bao-tuong-tac-doc-tinh')).toBe(true);

    for (const diagram of CANONICAL_DIAGRAMS_18) {
      expect(diagram.svg_content).toBeTruthy();
      const svg = diagram.svg_content!;
      expect(isSafeSvgMarkup(svg)).toBe(true);
      expect(Buffer.byteLength(svg, 'utf8')).toBeLessThanOrEqual(25 * 1024);
      expect(svg).toContain('var(--cl-');
    }
  });

  it('provides 5 strategic pillars, 4 v2 prompt templates, and 36 strategic editorial jobs with strict YMYL boundaries', () => {
    expect(EDITORIAL_PILLARS_5).toHaveLength(5);
    expect(EDITORIAL_TEMPLATES_V2).toHaveLength(4);
    expect(EDITORIAL_TOPICS_36_JOBS).toHaveLength(36);
    expect(EXPANDED_GLOSSARY_V2).toHaveLength(8);

    const uniqueSlugs = new Set(EDITORIAL_TOPICS_36_JOBS.map((j) => j.target_slug));
    const uniqueCovers = new Set(EDITORIAL_TOPICS_36_JOBS.map((j) => j.planned_cover_key));
    expect(uniqueSlugs.size).toBe(36);
    expect(uniqueCovers.size).toBe(36);

    const canonicalDiagramSlugs = new Set(CANONICAL_DIAGRAMS_18.map((d) => d.slug));
    for (const job of EDITORIAL_TOPICS_36_JOBS) {
      expect(canonicalDiagramSlugs.has(job.primary_diagram_slug || '')).toBe(true);
    }

    // Articles 24-36 (index 23..35) are Pillar 4 & 5 -> health_sensitive = true
    for (let i = 23; i < 36; i += 1) {
      expect(EDITORIAL_TOPICS_36_JOBS[i].health_sensitive).toBe(true);
    }

    // Article 35 (Hạt mơ đắng Úc & Amygdalin) must lock CTA to null
    const art35 = EDITORIAL_TOPICS_36_JOBS[34];
    expect(art35.target_slug).toContain('hat-mo-dang');
    expect(art35.high_toxicity_locked).toBe(true);
    expect(art35.target_cta_slug).toBeNull();
  });

  it('merges canonical diagrams, 23 glossary terms, and 36 AI jobs cleanly into initial seed state', () => {
    const seed = createInitialSeedState();
    expect(seed.diagrams.length).toBeGreaterThanOrEqual(21);
    expect(seed.glossaryTerms.length).toBeGreaterThanOrEqual(23);
    expect(seed.aiPillars).toHaveLength(5);
    expect(seed.aiJobs).toHaveLength(36);
    expect(seed.mediaUsageLogs.length).toBeGreaterThanOrEqual(3);
  });

  it('computes deterministic SHA-256 hex digest via Web Crypto API for Layer-1 media dedup', async () => {
    const bufA = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
    const bufB = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
    const bufC = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 9, 8, 7, 6]);

    const hashA = await computeSha256Hex(bufA);
    const hashB = await computeSha256Hex(bufB);
    const hashC = await computeSha256Hex(bufC);

    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
  });

  it('blocks duplicate cover URLs (Layer-2 1-1 lock) and checks Spec 13 magazine depth in auditArticleDraft', () => {
    const dupReport = auditArticleDraft({
      title: 'Cách nấu cơm gạo lứt đỏ mềm dẻo trong 7 ngày',
      geo_direct_answer:
        'Ngâm gạo lứt đỏ 6 đến 8 tiếng trước khi nấu với chút muối biển giúp hạt mềm dẻo và dễ tiêu hóa hơn cho người mới bắt đầu chuyển đổi bữa ăn hằng ngày cùng gia đình Việt Nam theo nhịp quân bình.',
      content_markdown: `:::story Tình huống đời thực
Chị Hoa bắt đầu trộn 30% gạo lứt đỏ vào bữa trưa.
:::

## 1. Cách ngâm gạo lứt êm bụng

Nội dung chi tiết hướng dẫn ngâm gạo lứt đỏ với nước ấm, chọn nồi áp suất phù hợp và kết hợp cùng canh củ sen, rau củ rễ nhóm Câu 5 để hệ tiêu hóa thích nghi êm ái trong tuần đầu tiên mà không cảm thấy khô cứng hay đầy bụng khó tiêu sau bữa trưa văn phòng bận rộn.

:::counterpoint Góc nhìn phản biện công tâm
Người đau dạ dày cấp nên ăn dạng cháo mềm và tham khảo ý kiến bác sĩ chuyên khoa.
:::

## 2. Thử nghiệm nhỏ 7 ngày

:::experiment Thử nghiệm 7 ngày
Thử áp dụng trong 7 bữa trưa liên tiếp và ghi chú cảm nhận bụng nhẹ.
:::`,
      cover_image_url: '/api/files/uploads/article/shared-cover.webp',
      currentArticleId: 'art-new',
      existingCoverUrls: [
        {
          articleId: 'art-existing',
          title: 'Bài đã xuất bản trước đó',
          url: '/api/files/uploads/article/shared-cover.webp',
        },
      ],
      micro_habit_swap: {
        before: 'Ăn cơm trắng nhanh trong 10 phút',
        after: 'Trộn 30% gạo lứt đỏ và nhai 35 lần',
        impact: 'Êm bụng và tỉnh táo buổi chiều',
        timeNeeded: '5 phút',
      },
    });

    expect(dupReport.blockers.some((b) => b.code === 'DUPLICATE_COVER_IMAGE')).toBe(true);
    expect(dupReport.passes.some((p) => p.code === 'COUNTERPOINT_OK')).toBe(true);
    expect(dupReport.passes.some((p) => p.code === 'STORY_EXPERIMENT_OK')).toBe(true);
  });
});
