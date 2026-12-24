import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  buildPurgeCacheKeys,
  clampDailyLimit,
  getIctDateString,
  resolveCategoryMapping,
  verifyBearerSecret,
} from '../workers/content-worker/src/schemaMap';
import {
  assembleFinalArticleHtml,
  auditArticle,
  REQUIRED_10_BLOCKS,
} from '../workers/content-worker/src/ymylAudit';
import worker from '../workers/content-worker/src/index';
import type { ContentWorkerEnv, GeneratedArticlePayload } from '../workers/content-worker/src/types';

function buildFull10BlockPayload(extraBody = ''): GeneratedArticlePayload {
  const filler = Array.from({ length: 170 }, (_, i) =>
    `Đoạn thực hành nhịp sinh học và bữa cơm Câu số 5 quân bình thứ ${i + 1} giúp tiêu hóa nhẹ nhàng và giấc ngủ sâu ổn định mỗi ngày.`
  ).join(' ');

  return {
    slug: 'can-bang-noi-moi-va-nhip-sinh-hoc',
    title: 'Nguyên lý tự cân bằng nội môi và nhịp sinh học hằng ngày',
    meta_title: 'Tự cân bằng nội môi & nhịp sinh học | chualanh.net',
    meta_description: 'Hướng dẫn nuôi dưỡng cơ chế cân bằng nội môi bằng bữa ăn ấm bụng và giấc ngủ giờ vàng chuẩn YMYL.',
    excerpt: 'Cơ thể luôn tự điều chỉnh thân nhiệt, đường huyết và giấc ngủ khi được nuôi dưỡng đúng nhịp sinh học.',
    geo_direct_answer:
      'Cân bằng nội môi là khả năng tự điều chỉnh thân nhiệt, đường huyết và huyết áp của cơ thể thông qua trục thần kinh nội tiết khi duy trì bữa ăn ổn định và giấc ngủ đủ sâu.',
    reading_time_min: 10,
    cover_image_prompt: 'Warm wooden table with brown rice bowl and morning sunlight',
    cover_image_alt: 'Bữa cơm gạo lứt buổi sáng ấm bụng',
    cover_image_caption: 'Bữa cơm ấm bụng giúp ổn định nhịp sinh học.',
    inline_image_prompt: 'Calm botanical tea and notebook in morning dew light',
    inline_image_alt: 'Trà thảo mộc ấm và sổ tay theo dõi thói quen',
    inline_image_caption: 'Ghi chép ngắn mỗi sáng giúp theo dõi cơ thể.',
    svg_diagram:
      '<svg viewBox="0 0 840 400" xmlns="http://www.w3.org/2000/svg"><style>.bg{fill:#f9f7f2}[data-theme="night"] .bg{fill:#1b1815}</style><rect class="bg" width="840" height="400"/></svg>',
    svg_caption: 'Sơ đồ cân bằng nội môi và nhịp sinh học.',
    body_html: `
      <aside class="cl-story"><p>Câu chuyện đời thường về nhịp sinh học buổi sáng.</p></aside>
      <section class="cl-geo-answer"><p>Tóm tắt Answer-First chuẩn khoa học.</p></section>
      <aside class="cl-red-flags"><h2>Dấu hiệu cờ đỏ cần đi khám ngay</h2><p>Đau ngực, khó thở, ngất xỉu cần cấp cứu y khoa ngay.</p></aside>
      <section class="cl-counterpoint"><h2>Góc nhìn phản biện</h2><p>${filler}</p></section>
      <figure class="cl-inline-figure"><img src="{{INLINE_IMAGE_URL}}" alt="Minh họa" /><figcaption>Chú thích ảnh</figcaption></figure>
      <div class="cl-table-wrap"><table class="cl-table"><thead><tr><th>Khung giờ</th><th>Thói quen</th></tr></thead><tbody><tr><td>06:30</td><td>Đón nắng sớm</td></tr></tbody></table></div>
      <section class="cl-three-pillars"><div class="cl-pillars-grid"><div class="cl-pillar-card"><h3>Trụ cột 1</h3><p>Ăn ấm</p></div></div></section>
      <section class="cl-experiment"><h2>Thử nghiệm 7 ngày</h2><p>Ghi nhật ký ngủ và tiêu hóa.</p></section>
      <section class="cl-faq">
        <details class="cl-faq-item"><summary>Câu 1?</summary><p>Đáp 1.</p></details>
        <details class="cl-faq-item"><summary>Câu 2?</summary><p>Đáp 2.</p></details>
        <details class="cl-faq-item"><summary>Câu 3?</summary><p>Đáp 3.</p></details>
        <details class="cl-faq-item"><summary>Câu 4?</summary><p>Đáp 4.</p></details>
        <details class="cl-faq-item"><summary>Câu 5?</summary><p>Đáp 5.</p></details>
      </section>
      <aside class="cl-ymyl-banner"><p>Tài liệu giáo dục lối sống của Ban Biên Tập chualanh.net, không thay thế bác sĩ.</p></aside>
      ${extraBody}
    `,
    micro_habit_swap: {
      before: 'Ăn tối muộn sau 21 giờ',
      after: 'Hoàn tất bữa tối trước 19 giờ',
      impact: 'Giúp giấc ngủ sâu và dạ dày nhẹ êm hơn',
      timeNeeded: '7 ngày',
    },
    outline_sections: ['Cơ chế nội môi', 'Bảng nhịp sinh học', 'Thử nghiệm 7 ngày'],
    faq: [
      { q: 'Câu 1?', a: 'Đáp 1.' },
      { q: 'Câu 2?', a: 'Đáp 2.' },
      { q: 'Câu 3?', a: 'Đáp 3.' },
      { q: 'Câu 4?', a: 'Đáp 4.' },
      { q: 'Câu 5?', a: 'Đáp 5.' },
    ],
    references: [
      { title: 'WHO Healthy Diet Guidelines', source: 'WHO', url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet' },
      { title: 'NIH Circadian Rhythms Overview', source: 'NIH NIGMS', url: 'https://www.nigms.nih.gov/education/fact-sheets/Pages/circadian-rhythms.aspx' },
    ],
  };
}

describe('chualanh-content-worker migrations & schema alignment', () => {
  it('root 0020 and worker 0017 migrations are clean D1 SQL (no -- comments, no WITH, no BEGIN TRANSACTION)', () => {
    const rootSql = fs.readFileSync(
      path.resolve(process.cwd(), 'migrations/0020_content_worker_queue.sql'),
      'utf8'
    );
    const workerSql = fs.readFileSync(
      path.resolve(process.cwd(), 'workers/content-worker/migrations/0017_content_worker_queue.sql'),
      'utf8'
    );

    expect(rootSql).toBe(workerSql);
    expect(rootSql).not.toMatch(/^\s*--/m);
    expect(rootSql).not.toMatch(/\bWITH\s+[a-z0-9_]+\s+AS\s*\(/i);
    expect(rootSql).not.toMatch(/BEGIN\s+TRANSACTION/i);
    expect(rootSql).toContain('CREATE TABLE IF NOT EXISTS content_queue');
    expect(rootSql).toContain('CREATE TABLE IF NOT EXISTS content_worker_runs');
    expect(rootSql).toContain("'high_toxicity_risk'");
  });

  it('maps all 6 spec category slugs and repo aliases deterministically to chualanh-db category_ids', () => {
    expect(resolveCategoryMapping('chua-lanh-tu-nhien')?.categoryId).toBe('cat-triet-ly');
    expect(resolveCategoryMapping('thuc-duong-hien-dai')?.categoryId).toBe('cat-thuc-duong');
    expect(resolveCategoryMapping('thuc-pham-quan-binh')?.categoryId).toBe('cat-thuc-pham');
    expect(resolveCategoryMapping('loi-song-sinh-hoc')?.categoryId).toBe('cat-nhip-sinh-hoc');
    expect(resolveCategoryMapping('benh-ly-tham-khao')?.categoryId).toBe('cat-benh-ly');
    expect(resolveCategoryMapping('duoc-thao-uc')?.categoryId).toBe('cat-duoc-thao');
    expect(resolveCategoryMapping('unknown-slug')).toBeNull();
  });

  it('purges both chualanh-net live KV keys (v2) and spec cache:* keys', () => {
    const keys = buildPurgeCacheKeys('thuc-duong-hien-dai', 'bai-test');
    expect(keys).toContain('articles:published:v2');
    expect(keys).toContain('seo:registry:v2');
    expect(keys).toContain('seo:sitemap');
    expect(keys).toContain('cache:home');
    expect(keys).toContain('cache:category:thuc-duong-hien-dai');
    expect(keys).toContain('cache:article:bai-test');
  });

  it('clamps daily quota to 1..3 and computes ICT date cleanly', () => {
    expect(clampDailyLimit('3')).toBe(3);
    expect(clampDailyLimit('10')).toBe(3);
    expect(clampDailyLimit('0')).toBe(1);
    expect(getIctDateString(new Date('2026-12-24T18:30:00.000Z'))).toBe('2026-12-25');
  });
});

describe('chualanh-content-worker YMYL 10-block audit & high_toxicity_risk lock', () => {
  it('passes valid 10-block article >= 1600 words with >= 2 medical references', () => {
    const payload = buildFull10BlockPayload();
    const finalHtml = assembleFinalArticleHtml({
      payload,
      inlineUrl: 'https://media.chualanh.net/articles/auto-test/inline.jpg',
      riskLevel: 'moderate_ymyl',
    });
    const report = auditArticle({ finalHtml, payload, riskLevel: 'moderate_ymyl' });

    expect(report.blockers).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.wordCount).toBeGreaterThanOrEqual(1600);
    expect(report.presentBlocks.length).toBe(REQUIRED_10_BLOCKS.length);
    expect(report.validReferenceCount).toBe(2);
    expect(finalHtml).toContain('https://media.chualanh.net/articles/auto-test/inline.jpg');
  });

  it('enforces high_toxicity_risk CTA lock by stripping .cl-cta-box and /go/ links and adding data-cta-locked="true"', () => {
    const payload = buildFull10BlockPayload(
      '<aside class="cl-cta-box"><a href="/go/mua-thao-moc">Mua ngay</a></aside>'
    );
    const finalHtml = assembleFinalArticleHtml({
      payload,
      inlineUrl: 'https://media.chualanh.net/articles/auto-toxic/inline.jpg',
      riskLevel: 'high_toxicity_risk',
    });
    const report = auditArticle({ finalHtml, payload, riskLevel: 'high_toxicity_risk' });

    expect(finalHtml).toContain('data-cta-locked="true"');
    expect(finalHtml).toContain('cl-toxicity-alert');
    expect(finalHtml).not.toContain('cl-cta-box');
    expect(finalHtml).not.toContain('/go/');
    expect(report.ctaLocked).toBe(true);
    expect(report.ok).toBe(true);
  });

  it('blocks forbidden medical claims and non-independent brand mentions', () => {
    const payload = buildFull10BlockPayload('<p>Đây là thần dược chữa khỏi 100% theo kênh youtube CLB100.</p>');
    const finalHtml = assembleFinalArticleHtml({
      payload,
      inlineUrl: 'https://media.chualanh.net/articles/auto-bad/inline.jpg',
      riskLevel: 'moderate_ymyl',
    });
    const report = auditArticle({ finalHtml, payload, riskLevel: 'moderate_ymyl' });

    expect(report.ok).toBe(false);
    expect(report.blockers.length).toBeGreaterThanOrEqual(2);
  });
});

describe('chualanh-content-worker HTTP security & endpoints', () => {
  const secret = 'super-secret-content-worker-token-32chars';

  it('verifies constant-time Bearer secret and fails closed when unconfigured', () => {
    const req = new Request('https://worker.test/api/status', {
      headers: { Authorization: `Bearer ${secret}` },
    });
    expect(verifyBearerSecret(req, secret).ok).toBe(true);
    expect(verifyBearerSecret(req, 'wrong-secret-value-123456').status).toBe(401);
    expect(verifyBearerSecret(req, '').status).toBe(503);
  });

  it('serves /health publicly and blocks /api/status without Bearer token', async () => {
    const mockEnv = {
      ADMIN_API_SECRET: secret,
      DAILY_ARTICLE_LIMIT: '3',
      SITE_URL: 'https://chualanh.net',
    } as unknown as ContentWorkerEnv;

    const healthRes = await worker.fetch(new Request('https://worker.test/health'), mockEnv);
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as { ok: boolean; worker: string };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.worker).toBe('chualanh-content-worker');

    const unauthRes = await worker.fetch(new Request('https://worker.test/api/status'), mockEnv);
    expect(unauthRes.status).toBe(401);
  });
});
