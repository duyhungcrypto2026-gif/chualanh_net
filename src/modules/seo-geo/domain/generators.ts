import type {
  AustralianHerb,
  FoodItem,
  HealingProtocol,
  HealthCondition,
  SeoGeoMetadata,
} from '../../../shared/types';
import type { SeedDatabaseState } from '../../../data/seedData';
import { YMYL_GLOBAL_DISCLAIMER } from '../../../shared/ymyl';

export function generateRobotsTxt(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return [
    '# chualanh.net — Robots & AI Search Crawler Policy (SEO + GEO)',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    `# AI Knowledge Map: ${cleanOrigin}/llms.txt`,
    `# Full AI Knowledge Digest: ${cleanOrigin}/llms-full.txt`,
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
    const changefreq = item.route_path === '/' || item.entity_type === 'page' ? 'weekly' : 'monthly';
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      '  </url>',
    ].join('\n');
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
    '> Xuất bản độc lập bởi: **Ban Biên Tập chualanh.net**',
    '> Triết lý thực hành: **Ăn lành – Ngủ đủ – Tập đều – Sống vui**',
    `> Tuyên bố miễn trừ YMYL: ${YMYL_GLOBAL_DISCLAIMER}`,
    '',
    '## Nguyên tắc Minh bạch & An toàn YMYL',
    '- Toàn bộ nội dung thuần túy giáo dục lối sống, không thay thế chẩn đoán hay đơn thuốc bác sĩ.',
    '- Tuyệt đối không gắn tên cá nhân bên ngoài; đứng tên duy nhất Ban Biên Tập chualanh.net.',
    '- Chặn tuyệt đối tuyên bố chữa khỏi 100% và chặn nút mua hàng đối với nhóm dược thảo độc tính cao (như Hạt mơ đắng Úc chứa Amygdalin).',
    '',
    '## Danh mục Tri thức Trọng tâm (Xếp hạng ưu tiên GEO)',
    '',
  ];

  for (const item of sorted) {
    const fullUrl = `${cleanOrigin}${item.route_path}`;
    lines.push(`### [${item.meta_title}](${fullUrl})`);
    lines.push(`- **Đường dẫn:** ${item.route_path} (Schema: ${item.schema_type} · Ưu tiên: ${item.llms_txt_priority})`);
    lines.push(`- **Answer-First:** ${item.geo_direct_answer}`);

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

export function generateLlmsFullDigest(origin: string, state: SeedDatabaseState): string {
  const base = generateLlmsTxt(origin, state.seoMeta, true);
  const cleanOrigin = origin.replace(/\/+$/, '');

  const q5 = state.foods.filter((f) => f.classification === 'prefer_q5');
  const q3 = state.foods.filter((f) => f.classification === 'avoid_q3');
  const condFoods = state.foods.filter((f) => f.classification === 'conditional');

  const sections: string[] = [
    base,
    '---',
    '',
    '## Tổng hợp Phân loại Thực phẩm Thực dưỡng (Câu 5 & Câu 3)',
    '',
    '### Nhóm Câu số 5 — Nên ưu tiên hằng ngày',
    ...q5.map(
      (f) => `- **${f.name}** (${cleanOrigin}/thuc-pham/${f.slug}): ${f.summary} *Mẹo nấu:* ${f.cooking_tip}`
    ),
    '',
    '### Nhóm Câu số 3 — Nên tạm tránh trong giai đoạn quân bình',
    ...q3.map(
      (f) => `- **${f.name}** (${cleanOrigin}/thuc-pham/${f.slug}): ${f.summary}`
    ),
    '',
    '### Nhóm dùng có điều kiện theo thể trạng',
    ...condFoods.map(
      (f) => `- **${f.name}** (${cleanOrigin}/thuc-pham/${f.slug}): ${f.summary}`
    ),
    '',
    '## Hồ sơ Dược thảo Úc & Cảnh báo Độc tính Cao',
    ...state.herbs.map((h) => {
      const riskTag =
        h.risk_level === 'high_toxicity_risk'
          ? '[CẢNH BÁO ĐỘC TÍNH CAO — KHÔNG GẮN NÚT MUA HÀNG]'
          : h.risk_level === 'moderate_caution'
          ? '[Cần thận trọng tương tác]'
          : '[Tham khảo phổ biến]';
      return `- **${h.name}** ${riskTag} (${cleanOrigin}/duoc-thao-uc/${h.slug}): ${h.summary} *Cảnh báo:* ${h.safety_warning}`;
    }),
    '',
    '## Phác đồ Lối sống & Thói quen Cốt lõi',
    ...state.protocols.flatMap((p) => [
      `### ${p.title} (${cleanOrigin}/phac-do/${p.slug})`,
      `- **Tóm tắt:** ${p.geo_direct_answer}`,
      ...p.steps.map((s) => `  ${s.step_number}. ${s.title}${s.time_window ? ` (${s.time_window})` : ''}: ${s.action_detail}`),
      '',
    ]),
    '## Hồ sơ Bệnh lý Tham khảo Lối sống (YMYL)',
    ...state.conditions.map(
      (c) => `- **${c.name}** (${cleanOrigin}/benh-ly/${c.slug}): ${c.geo_direct_answer} *Lưu ý y khoa:* ${c.medical_disclaimer}`
    ),
    '',
    '## Các Bài Pillar từ Ban Biên Tập chualanh.net',
    ...state.articles
      .filter((a) => a.status === 'published')
      .map(
        (a) =>
          `- **${a.title}** (${cleanOrigin}/bai-viet/${a.slug}): ${a.geo_direct_answer} | *Micro-Habit Swap:* ${a.micro_habit_swap.before} → ${a.micro_habit_swap.after}`
      ),
  ];

  return sections.join('\n');
}

function buildBreadcrumbList(origin: string, routePath: string, title: string): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const items: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Trang chủ chualanh.net',
      item: `${cleanOrigin}/`,
    },
  ];

  const segments = routePath.split('/').filter(Boolean);
  const sectionLabels: Record<string, string> = {
    'thuc-pham': 'Thực phẩm Câu 3 & Câu 5',
    'duoc-thao-uc': 'Dược thảo Úc tham khảo',
    'phac-do': 'Phác đồ 7 bước quân bình',
    'benh-ly': 'Bệnh lý tham khảo lối sống',
    'bai-viet': 'Bài viết chuyên đề',
    'quiz-am-duong': 'Trắc nghiệm Âm – Dương 30 giây',
    'trac-nghiem': 'Trắc nghiệm Âm – Dương 30 giây',
  };

  if (segments.length >= 1) {
    const first = segments[0];
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: sectionLabels[first] || title,
      item: `${cleanOrigin}/${first}`,
    });
  }

  if (segments.length >= 2) {
    items.push({
      '@type': 'ListItem',
      position: 3,
      name: title,
      item: `${cleanOrigin}${routePath}`,
    });
  }

  return {
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
}

export function buildSchemaJsonLd(
  origin: string,
  meta: SeoGeoMetadata,
  extra?: {
    herb?: AustralianHerb | null;
    protocol?: HealingProtocol | null;
    food?: FoodItem | null;
    condition?: HealthCondition | null;
  }
): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const fullUrl = `${cleanOrigin}${meta.route_path}`;

  const organization = {
    '@type': 'Organization',
    '@id': `${cleanOrigin}/#organization`,
    name: 'Ban Biên Tập chualanh.net',
    url: cleanOrigin,
  };

  const primaryNode: Record<string, unknown> = {
    '@type': meta.schema_type || 'Article',
    headline: meta.meta_title,
    name: meta.meta_title,
    description: meta.meta_description,
    url: fullUrl,
    inLanguage: 'vi-VN',
    author: { '@id': `${cleanOrigin}/#organization` },
    publisher: { '@id': `${cleanOrigin}/#organization` },
  };

  if (extra?.herb && extra.herb.risk_level !== 'high_toxicity_risk') {
    primaryNode['@type'] = 'Product';
    primaryNode.name = extra.herb.name;
    primaryNode.description = extra.herb.summary;
    primaryNode.category = extra.herb.organ_system;
    if (extra.herb.reference_price_vnd > 0) {
      primaryNode.offers = {
        '@type': 'Offer',
        priceCurrency: 'VND',
        price: extra.herb.reference_price_vnd,
        availability: 'https://schema.org/InStock',
      };
    }
  } else if (extra?.protocol) {
    primaryNode['@type'] = 'HowTo';
    primaryNode.name = extra.protocol.title;
    primaryNode.description = extra.protocol.geo_direct_answer;
    primaryNode.step = extra.protocol.steps.map((s) => ({
      '@type': 'HowToStep',
      position: s.step_number,
      name: s.title,
      text: s.action_detail,
    }));
  } else if (extra?.condition) {
    primaryNode['@type'] = 'MedicalWebPage';
    primaryNode.name = extra.condition.name;
    primaryNode.about = extra.condition.organ_system;
    primaryNode.description = extra.condition.geo_direct_answer;
  }

  const graph: Record<string, unknown>[] = [
    organization,
    primaryNode,
    buildBreadcrumbList(cleanOrigin, meta.route_path, meta.meta_title),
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

export interface ResolvedRouteSeo {
  meta: SeoGeoMetadata;
  imageUrl: string;
  ogType: 'website' | 'article' | 'product';
  jsonLd: Record<string, unknown>;
}

export function resolveSeoForRoute(
  origin: string,
  pathname: string,
  state: SeedDatabaseState
): ResolvedRouteSeo {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const defaultImage = `${cleanOrigin}/src/assets/images/hero_macrobiotic_table_1797954987266.jpg`;

  // 1. Food detail: /thuc-pham/:slug
  if (cleanPath.startsWith('/thuc-pham/')) {
    const slug = decodeURIComponent(cleanPath.slice('/thuc-pham/'.length));
    const food = state.foods.find((f) => f.slug === slug);
    if (food) {
      const meta: SeoGeoMetadata = {
        id: `seo-food-${food.id}`,
        entity_type: 'food',
        entity_slug: food.slug,
        route_path: `/thuc-pham/${food.slug}`,
        meta_title: `${food.name} — Thực phẩm Thực dưỡng | chualanh.net`,
        meta_description: food.summary,
        geo_direct_answer: `${food.name}: ${food.summary} Cách chế biến: ${food.cooking_tip}`,
        schema_type: 'MedicalWebPage',
        faq: [],
        llms_txt_priority: 80,
        is_indexable: true,
        updated_at: new Date().toISOString(),
      };
      return {
        meta,
        imageUrl: food.image_url ? `${cleanOrigin}${food.image_url}` : defaultImage,
        ogType: 'article',
        jsonLd: buildSchemaJsonLd(cleanOrigin, meta, { food }),
      };
    }
  }

  // 2. Australian Herb detail: /duoc-thao-uc/:slug
  if (cleanPath.startsWith('/duoc-thao-uc/')) {
    const slug = decodeURIComponent(cleanPath.slice('/duoc-thao-uc/'.length));
    const herb = state.herbs.find((h) => h.slug === slug || h.slug.startsWith(`${slug}-`));
    if (herb) {
      const isHighRisk = herb.risk_level === 'high_toxicity_risk';
      const meta: SeoGeoMetadata = {
        id: `seo-herb-${herb.id}`,
        entity_type: 'herb',
        entity_slug: herb.slug,
        route_path: `/duoc-thao-uc/${herb.slug}`,
        meta_title: `${herb.name} | Dược thảo Úc chualanh.net`,
        meta_description: herb.summary,
        geo_direct_answer: `${herb.name} (${herb.english_name}): ${herb.summary} Lưu ý an toàn: ${herb.safety_warning}`,
        schema_type: isHighRisk ? 'MedicalWebPage' : 'Product',
        faq: [],
        llms_txt_priority: isHighRisk ? 94 : 84,
        is_indexable: true,
        updated_at: new Date().toISOString(),
      };
      return {
        meta,
        imageUrl: herb.image_url ? `${cleanOrigin}${herb.image_url}` : defaultImage,
        ogType: isHighRisk ? 'article' : 'product',
        jsonLd: buildSchemaJsonLd(cleanOrigin, meta, { herb }),
      };
    }
  }

  // 3. Protocol detail: /phac-do/:slug
  if (cleanPath.startsWith('/phac-do/')) {
    const slug = decodeURIComponent(cleanPath.slice('/phac-do/'.length));
    const protocol = state.protocols.find((p) => p.slug === slug);
    if (protocol) {
      const meta: SeoGeoMetadata = {
        id: `seo-proto-${protocol.id}`,
        entity_type: 'protocol',
        entity_slug: protocol.slug,
        route_path: `/phac-do/${protocol.slug}`,
        meta_title: `${protocol.title} | chualanh.net`,
        meta_description: protocol.summary,
        geo_direct_answer: protocol.geo_direct_answer,
        schema_type: 'HowTo',
        faq: [],
        llms_txt_priority: 88,
        is_indexable: true,
        updated_at: new Date().toISOString(),
      };
      return {
        meta,
        imageUrl: protocol.image_url ? `${cleanOrigin}${protocol.image_url}` : defaultImage,
        ogType: 'article',
        jsonLd: buildSchemaJsonLd(cleanOrigin, meta, { protocol }),
      };
    }
  }

  // 4. Health Condition detail: /benh-ly/:slug
  if (cleanPath.startsWith('/benh-ly/')) {
    const slug = decodeURIComponent(cleanPath.slice('/benh-ly/'.length));
    const condition = state.conditions.find((c) => c.slug === slug);
    if (condition) {
      const meta: SeoGeoMetadata = {
        id: `seo-cond-${condition.id}`,
        entity_type: 'condition',
        entity_slug: condition.slug,
        route_path: `/benh-ly/${condition.slug}`,
        meta_title: `${condition.name} | chualanh.net`,
        meta_description: condition.summary,
        geo_direct_answer: condition.geo_direct_answer,
        schema_type: 'MedicalWebPage',
        faq: [
          {
            q: `Trọng tâm lối sống cho ${condition.name} là gì?`,
            a: condition.lifestyle_focus,
          },
        ],
        llms_txt_priority: 86,
        is_indexable: true,
        updated_at: new Date().toISOString(),
      };
      return {
        meta,
        imageUrl: defaultImage,
        ogType: 'article',
        jsonLd: buildSchemaJsonLd(cleanOrigin, meta, { condition }),
      };
    }
  }

  // 5. Article detail: /bai-viet/:slug
  if (cleanPath.startsWith('/bai-viet/')) {
    const slug = decodeURIComponent(cleanPath.slice('/bai-viet/'.length));
    const article = state.articles.find((a) => a.slug === slug);
    const existing = state.seoMeta.find((s) => s.route_path === cleanPath);
    if (article) {
      const meta: SeoGeoMetadata = existing || {
        id: `seo-art-${article.id}`,
        entity_type: 'article',
        entity_slug: article.slug,
        route_path: `/bai-viet/${article.slug}`,
        meta_title: `${article.title} | chualanh.net`,
        meta_description: article.excerpt,
        geo_direct_answer: article.geo_direct_answer,
        schema_type: 'Article',
        faq: [],
        llms_txt_priority: 85,
        is_indexable: article.status === 'published',
        updated_at: article.published_at,
      };
      return {
        meta,
        imageUrl: article.cover_image_url ? `${cleanOrigin}${article.cover_image_url}` : defaultImage,
        ogType: 'article',
        jsonLd: buildSchemaJsonLd(cleanOrigin, meta),
      };
    }
  }

  // 6. Static / Top-level route lookup
  const exact = state.seoMeta.find((s) => s.route_path === cleanPath) || state.seoMeta[0];
  return {
    meta: exact,
    imageUrl: defaultImage,
    ogType: exact.schema_type === 'WebSite' ? 'website' : 'article',
    jsonLd: buildSchemaJsonLd(cleanOrigin, exact),
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectSeoIntoHtml(
  html: string,
  origin: string,
  resolved: ResolvedRouteSeo
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}${resolved.meta.route_path}`;
  const safeTitle = escapeHtmlAttr(resolved.meta.meta_title);
  const safeDesc = escapeHtmlAttr(resolved.meta.meta_description);
  const safeImg = escapeHtmlAttr(resolved.imageUrl);
  const safeCanonical = escapeHtmlAttr(canonicalUrl);
  const safeJsonLd = JSON.stringify(resolved.jsonLd).replace(/</g, '\\u003c');

  const injectedHeadTags = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    `<meta property="og:image" content="${safeImg}" />`,
    `<meta property="og:site_name" content="chualanh.net" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    `<script id="chualanh-jsonld" type="application/ld+json">${safeJsonLd}</script>`,
  ].join('\n    ');

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${resolved.ogType}" />`
    );

  out = out.replace('</head>', `    ${injectedHeadTags}\n  </head>`);
  return out;
}
