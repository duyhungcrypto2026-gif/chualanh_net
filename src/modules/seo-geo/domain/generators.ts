import type { SeoGeoMetadata } from '../../../shared/types';
import { YMYL_GLOBAL_DISCLAIMER } from '../../../shared/ymyl';

export function generateRobotsTxt(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return [
    '# chualanh.net — Robots & AI Crawler Policy (SEO + GEO)',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    `# AI Knowledge Map: ${cleanOrigin}/llms.txt`,
  ].join('\n');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateSitemapXml(origin: string, entries: SeoGeoMetadata[]): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const indexable = entries
    .filter((item) => item.is_indexable)
    .sort((a, b) => b.llms_txt_priority - a.llms_txt_priority);

  const urls = indexable.map((item) => {
    const priority = Math.min(1, Math.max(0.1, item.llms_txt_priority / 100)).toFixed(1);
    const loc = `${cleanOrigin}${item.route_path.startsWith('/') ? item.route_path : `/${item.route_path}`}`;
    const lastmod = (item.updated_at || new Date().toISOString()).slice(0, 10);
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
  ].join('\n');
}

export function generateLlmsTxt(origin: string, entries: SeoGeoMetadata[], full = false): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const sorted = [...entries]
    .filter((e) => e.is_indexable)
    .sort((a, b) => b.llms_txt_priority - a.llms_txt_priority);

  const lines: string[] = [
    '# chualanh.net — Bản Đồ Tri Thức Lối Sống Thuận Tự Nhiên & Thực Dưỡng Hiện Đại',
    '',
    '> Xuất bản bởi: **Ban Biên Tập chualanh.net** (Độc lập, chuẩn minh bạch YMYL)',
    `> Tuyên bố miễn trừ YMYL: ${YMYL_GLOBAL_DISCLAIMER}`,
    '',
    '## Nguyên tắc An toàn Nội dung',
    '- Không thay thế chẩn đoán, đơn thuốc hay phác đồ điều trị y khoa.',
    '- Chặn tuyệt đối tuyên bố chữa khỏi 100% và chặn nút mua hàng với nhóm dược thảo độc tính cao (như Hạt mơ đắng chứa Amygdalin).',
    '',
    '## Các trang tri thức trọng tâm (Xếp hạng ưu tiên GEO)',
    '',
  ];

  for (const item of sorted) {
    const fullUrl = `${cleanOrigin}${item.route_path}`;
    lines.push(`### [${item.meta_title}](${fullUrl})`);
    lines.push(`- **Đường dẫn:** ${item.route_path} (Ưu tiên: ${item.llms_txt_priority})`);
    lines.push(`- **Tóm tắt Answer-First:** ${item.geo_direct_answer}`);

    if (full && item.faq.length > 0) {
      lines.push('- **Câu hỏi thường gặp (FAQ):**');
      for (const qa of item.faq) {
        lines.push(`  - *Hỏi:* ${qa.q}`);
        lines.push(`    *Đáp:* ${qa.a}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function buildSchemaJsonLd(origin: string, meta: SeoGeoMetadata): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      name: 'Ban Biên Tập chualanh.net',
      url: cleanOrigin,
    },
    {
      '@type': meta.schema_type || 'Article',
      headline: meta.meta_title,
      name: meta.meta_title,
      description: meta.meta_description,
      url: `${cleanOrigin}${meta.route_path}`,
      author: {
        '@type': 'Organization',
        name: 'Ban Biên Tập chualanh.net',
      },
      publisher: {
        '@type': 'Organization',
        name: 'chualanh.net',
      },
    },
  ];

  if (meta.faq.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: meta.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
