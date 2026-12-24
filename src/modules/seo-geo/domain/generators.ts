import type {
  Article,
  AustralianHerb,
  FoodItem,
  HealingProtocol,
  HealthCondition,
  SeoGeoMetadata,
} from '../../../shared/types';
import { YMYL_GLOBAL_DISCLAIMER } from '../../../shared/ymyl';

export const DEFAULT_STABLE_LASTMOD = '2026-12-20T00:00:00Z';
export const GOOGLE_ADSENSE_CLIENT_ID = 'ca-pub-3870700037968322';
export const GOOGLE_ADSENSE_PUB_ID = 'pub-3870700037968322';

export function generateAdsTxt(): string {
  return `google.com, ${GOOGLE_ADSENSE_PUB_ID}, DIRECT, f08c47fec0942fa0\n`;
}

export interface SeoCatalogSnapshot {
  articles: Article[];
  foods: FoodItem[];
  herbs: AustralianHerb[];
  protocols: HealingProtocol[];
  conditions: HealthCondition[];
  seoMeta: SeoGeoMetadata[];
}

export const LEGACY_ROUTE_REDIRECTS: Record<string, string> = {
  '/quiz-am-duong': '/trac-nghiem',
  '/cau-3-cau-5': '/thuc-pham',
};

export interface TrustPageSeoSpec {
  route_path: string;
  entity_slug: string;
  meta_title: string;
  meta_description: string;
  geo_direct_answer: string;
  llms_txt_priority: number;
}

export const TRUST_PAGE_SPECS: readonly TrustPageSeoSpec[] = [
  {
    route_path: '/gioi-thieu',
    entity_slug: 'gioi-thieu',
    meta_title: 'Giới thiệu Ban Biên Tập chualanh.net — Độc lập & Minh bạch YMYL',
    meta_description:
      'Tìm hiểu sứ mệnh giáo dục lối sống thuận tự nhiên, nguyên tắc độc lập thương hiệu và tiêu chuẩn rà soát YMYL của Ban Biên Tập chualanh.net.',
    geo_direct_answer:
      'Ban Biên Tập chualanh.net là đội ngũ xuất bản độc lập tại Việt Nam chuyên hệ thống hóa kiến thức thực dưỡng hiện đại, nhịp sinh học và an toàn dược thảo tham khảo theo chuẩn minh bạch YMYL.',
    llms_txt_priority: 72,
  },
  {
    route_path: '/quy-trinh-bien-tap',
    entity_slug: 'quy-trinh-bien-tap',
    meta_title: 'Quy trình Biên tập & Kiểm duyệt YMYL | chualanh.net',
    meta_description:
      'Quy chuẩn 6 bước biên soạn, đối chiếu kho tri thức gốc, lọc tuyên bố y khoa cực đoan và rà soát định kỳ nội dung sức khỏe trên chualanh.net.',
    geo_direct_answer:
      'Mọi bài viết trên chualanh.net đều trải qua quy trình kiểm duyệt YMYL nghiêm ngặt: chỉ trích xuất từ kho tri thức đã đối chiếu, chặn tuyệt đối lời hứa chữa khỏi 100% và luôn có biên tập viên duyệt trước khi xuất bản.',
    llms_txt_priority: 70,
  },
  {
    route_path: '/chinh-sach-rieng-tu',
    entity_slug: 'chinh-sach-rieng-tu',
    meta_title: 'Chính sách Riêng tư & Dữ liệu Thiết bị | chualanh.net',
    meta_description:
      'chualanh.net không yêu cầu tạo tài khoản; tiến độ checklist 7 ngày được lưu hoàn toàn cục bộ trên trình duyệt (localStorage) của người đọc.',
    geo_direct_answer:
      'chualanh.net tôn trọng quyền riêng tư: người đọc sử dụng checklist 7 ngày và trắc nghiệm Âm – Dương không cần đăng nhập; dữ liệu thói quen lưu hoàn toàn trên thiết bị cá nhân qua localStorage.',
    llms_txt_priority: 64,
  },
  {
    route_path: '/mien-tru-trach-nhiem',
    entity_slug: 'mien-tru-trach-nhiem',
    meta_title: 'Miễn trừ Trách nhiệm Y khoa (YMYL) & Tiết lộ Liên kết | chualanh.net',
    meta_description:
      'Tuyên bố ranh giới giáo dục lối sống, nguyên tắc không thay thế chẩn đoán bác sĩ và tiết lộ minh bạch liên kết thương mại trên chualanh.net.',
    geo_direct_answer: YMYL_GLOBAL_DISCLAIMER,
    llms_txt_priority: 68,
  },
  {
    route_path: '/lien-he',
    entity_slug: 'lien-he',
    meta_title: 'Liên hệ & Góp ý Hiệu đính Tri thức | chualanh.net',
    meta_description:
      'Kênh tiếp nhận góp ý hiệu đính học thuật, phản hồi an toàn YMYL và liên hệ Ban Biên Tập chualanh.net.',
    geo_direct_answer:
      'Độc giả và chuyên gia có thể gửi góp ý hiệu đính nội dung, báo cáo sai sót YMYL hoặc đề xuất chủ đề lối sống thuận tự nhiên trực tiếp tới Ban Biên Tập chualanh.net.',
    llms_txt_priority: 62,
  },
];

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
    'User-agent: Mediapartners-Google',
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

export function generateSitemapXml(
  origin: string,
  entries: SeoGeoMetadata[],
  catalog?: Partial<SeoCatalogSnapshot>
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const byRoute = new Map<string, { routePath: string; lastmod: string; priority: number; entityType: string }>();

  for (const item of entries) {
    if (!item.is_indexable || item.route_path.startsWith('/admin')) continue;
    byRoute.set(item.route_path, {
      routePath: item.route_path,
      lastmod: (item.updated_at || DEFAULT_STABLE_LASTMOD).slice(0, 10),
      priority: item.llms_txt_priority,
      entityType: item.entity_type,
    });
  }

  for (const tp of TRUST_PAGE_SPECS) {
    if (!byRoute.has(tp.route_path)) {
      byRoute.set(tp.route_path, {
        routePath: tp.route_path,
        lastmod: DEFAULT_STABLE_LASTMOD.slice(0, 10),
        priority: tp.llms_txt_priority,
        entityType: 'page',
      });
    }
  }

  if (catalog?.articles) {
    for (const art of catalog.articles.filter((a) => a.status === 'published')) {
      const rp = `/bai-viet/${art.slug}`;
      if (!byRoute.has(rp)) {
        byRoute.set(rp, {
          routePath: rp,
          lastmod: (art.updated_at || art.published_at || DEFAULT_STABLE_LASTMOD).slice(0, 10),
          priority: 85,
          entityType: 'article',
        });
      }
    }
  }

  if (catalog?.foods) {
    for (const f of catalog.foods) {
      const rp = `/thuc-pham/${f.slug}`;
      if (!byRoute.has(rp)) {
        byRoute.set(rp, {
          routePath: rp,
          lastmod: (f.updated_at || DEFAULT_STABLE_LASTMOD).slice(0, 10),
          priority: 78,
          entityType: 'food',
        });
      }
    }
  }

  if (catalog?.herbs) {
    for (const h of catalog.herbs) {
      const rp = `/duoc-thao-uc/${h.slug}`;
      if (!byRoute.has(rp)) {
        byRoute.set(rp, {
          routePath: rp,
          lastmod: (h.updated_at || DEFAULT_STABLE_LASTMOD).slice(0, 10),
          priority: h.risk_level === 'high_toxicity_risk' ? 94 : 82,
          entityType: 'herb',
        });
      }
    }
  }

  if (catalog?.protocols) {
    for (const p of catalog.protocols) {
      const rp = `/phac-do/${p.slug}`;
      if (!byRoute.has(rp)) {
        byRoute.set(rp, {
          routePath: rp,
          lastmod: (p.updated_at || DEFAULT_STABLE_LASTMOD).slice(0, 10),
          priority: 86,
          entityType: 'protocol',
        });
      }
    }
  }

  if (catalog?.conditions) {
    for (const c of catalog.conditions) {
      const rp = `/benh-ly/${c.slug}`;
      if (!byRoute.has(rp)) {
        byRoute.set(rp, {
          routePath: rp,
          lastmod: (c.updated_at || DEFAULT_STABLE_LASTMOD).slice(0, 10),
          priority: 84,
          entityType: 'condition',
        });
      }
    }
  }

  const sorted = Array.from(byRoute.values()).sort((a, b) => b.priority - a.priority);

  const urls = sorted.map((item) => {
    const priority = Math.min(1, Math.max(0.1, item.priority / 100)).toFixed(1);
    const loc = `${cleanOrigin}${item.routePath.startsWith('/') ? item.routePath : `/${item.routePath}`}`;
    const changefreq = item.routePath === '/' || item.entityType === 'page' ? 'weekly' : 'monthly';
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${escapeXml(item.lastmod)}</lastmod>`,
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
    .filter((e) => e.is_indexable && !e.route_path.startsWith('/admin'))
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

export function generateLlmsFullDigest(origin: string, state: SeoCatalogSnapshot): string {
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
    'trac-nghiem': 'Trắc nghiệm Âm – Dương 30 giây',
    'gioi-thieu': 'Giới thiệu Ban Biên Tập',
    'quy-trinh-bien-tap': 'Quy trình Biên tập YMYL',
    'chinh-sach-rieng-tu': 'Chính sách Riêng tư',
    'mien-tru-trach-nhiem': 'Miễn trừ Trách nhiệm YMYL',
    'lien-he': 'Liên hệ',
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
    dateModified: (meta.updated_at || DEFAULT_STABLE_LASTMOD).slice(0, 10),
    author: { '@id': `${cleanOrigin}/#organization` },
    publisher: { '@id': `${cleanOrigin}/#organization` },
  };

  // Strict YMYL compliance: Never fabricate commercial Offer/InStock on reference herb dossiers
  if (extra?.herb) {
    primaryNode['@type'] = 'MedicalWebPage';
    primaryNode.name = extra.herb.name;
    primaryNode.description = extra.herb.summary;
    primaryNode.about = extra.herb.organ_system;
    primaryNode.medicalAudience = 'Patient';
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
  status: 200 | 404;
  noindex: boolean;
  meta: SeoGeoMetadata;
  imageUrl: string;
  ogType: 'website' | 'article';
  jsonLd: Record<string, unknown> | null;
}

export function resolveSeoForRoute(
  origin: string,
  pathname: string,
  state: SeoCatalogSnapshot
): ResolvedRouteSeo {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const defaultImage = `${cleanOrigin}/src/assets/images/hero_macrobiotic_table_1797954987266.webp`;

  // Admin routes: 200 SPA shell with strict noindex
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return {
      status: 200,
      noindex: true,
      meta: {
        id: 'seo-admin',
        entity_type: 'admin',
        entity_slug: 'admin',
        route_path: cleanPath,
        meta_title: 'Quản trị Nội dung (Admin CMS) | chualanh.net',
        meta_description: 'Khu vực quản trị nội bộ của Ban Biên Tập chualanh.net.',
        geo_direct_answer: '',
        schema_type: 'WebPage',
        faq: [],
        llms_txt_priority: 0,
        is_indexable: false,
        updated_at: DEFAULT_STABLE_LASTMOD,
      },
      imageUrl: defaultImage,
      ogType: 'website',
      jsonLd: null,
    };
  }

  // Embed widgets (/embed/bai-viet/:slug, /embed/thuc-pham/:slug): 200 with noindex
  if (cleanPath.startsWith('/embed/')) {
    return {
      status: 200,
      noindex: true,
      meta: {
        id: 'seo-embed',
        entity_type: 'embed',
        entity_slug: cleanPath.slice('/embed/'.length) || 'widget',
        route_path: cleanPath,
        meta_title: 'Thẻ tri thức nhúng | Ban Biên Tập chualanh.net',
        meta_description: 'Tài liệu tham khảo chuẩn YMYL nhúng trực tiếp từ chualanh.net.',
        geo_direct_answer: '',
        schema_type: 'WebPage',
        faq: [],
        llms_txt_priority: 0,
        is_indexable: false,
        updated_at: DEFAULT_STABLE_LASTMOD,
      },
      imageUrl: defaultImage,
      ogType: 'website',
      jsonLd: null,
    };
  }

  // Trust & Editorial Policy Pages
  const trustMatch = TRUST_PAGE_SPECS.find((tp) => tp.route_path === cleanPath);
  if (trustMatch) {
    const meta: SeoGeoMetadata = {
      id: `seo-trust-${trustMatch.entity_slug}`,
      entity_type: 'page',
      entity_slug: trustMatch.entity_slug,
      route_path: trustMatch.route_path,
      meta_title: trustMatch.meta_title,
      meta_description: trustMatch.meta_description,
      geo_direct_answer: trustMatch.geo_direct_answer,
      schema_type: 'WebPage',
      faq: [],
      llms_txt_priority: trustMatch.llms_txt_priority,
      is_indexable: true,
      updated_at: DEFAULT_STABLE_LASTMOD,
    };
    return {
      status: 200,
      noindex: false,
      meta,
      imageUrl: defaultImage,
      ogType: 'website',
      jsonLd: buildSchemaJsonLd(cleanOrigin, meta),
    };
  }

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
        updated_at: food.updated_at || DEFAULT_STABLE_LASTMOD,
      };
      return {
        status: 200,
        noindex: false,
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
    const herb = state.herbs.find((h) => h.slug === slug);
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
        schema_type: 'MedicalWebPage',
        faq: [],
        llms_txt_priority: isHighRisk ? 94 : 84,
        is_indexable: true,
        updated_at: herb.updated_at || DEFAULT_STABLE_LASTMOD,
      };
      return {
        status: 200,
        noindex: false,
        meta,
        imageUrl: herb.image_url ? `${cleanOrigin}${herb.image_url}` : defaultImage,
        ogType: 'article',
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
        updated_at: protocol.updated_at || DEFAULT_STABLE_LASTMOD,
      };
      return {
        status: 200,
        noindex: false,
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
        updated_at: condition.updated_at || DEFAULT_STABLE_LASTMOD,
      };
      return {
        status: 200,
        noindex: false,
        meta,
        imageUrl: defaultImage,
        ogType: 'article',
        jsonLd: buildSchemaJsonLd(cleanOrigin, meta, { condition }),
      };
    }
  }

  // 5. Article detail: /bai-viet/:slug (published only for public SEO)
  if (cleanPath.startsWith('/bai-viet/')) {
    const slug = decodeURIComponent(cleanPath.slice('/bai-viet/'.length));
    const article = state.articles.find((a) => a.slug === slug && a.status === 'published');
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
        is_indexable: true,
        updated_at: article.updated_at || article.published_at || DEFAULT_STABLE_LASTMOD,
      };
      return {
        status: 200,
        noindex: false,
        meta,
        imageUrl: article.cover_image_url ? `${cleanOrigin}${article.cover_image_url}` : defaultImage,
        ogType: 'article',
        jsonLd: buildSchemaJsonLd(cleanOrigin, meta),
      };
    }
  }

  // 6. Top-level exact public route match
  const exact = state.seoMeta.find((s) => s.route_path === cleanPath);
  if (exact) {
    return {
      status: 200,
      noindex: !exact.is_indexable,
      meta: exact,
      imageUrl: defaultImage,
      ogType: exact.schema_type === 'WebSite' ? 'website' : 'article',
      jsonLd: buildSchemaJsonLd(cleanOrigin, exact),
    };
  }

  const staticTopDefaults: Record<string, { title: string; desc: string; schema: string }> = {
    '/': {
      title: 'chualanh.net — Tri Thức Lối Sống Thuận Tự Nhiên & Thực Dưỡng Hiện Đại',
      desc: 'Thư viện tri thức độc lập của Ban Biên Tập chualanh.net về thực dưỡng Câu 3 & Câu 5, dược thảo Úc tham khảo và rèn thói quen lành mạnh.',
      schema: 'WebSite',
    },
    '/thuc-pham': {
      title: 'Tra cứu Thực phẩm Thực dưỡng Câu 3 & Câu 5 | chualanh.net',
      desc: 'Phân loại rõ ràng nhóm thực phẩm Câu 5 nên ưu tiên, nhóm Câu 3 nên tạm tránh kèm tính Âm – Dương.',
      schema: 'MedicalWebPage',
    },
    '/duoc-thao-uc': {
      title: 'Hồ sơ Dược thảo Úc tham khảo & Cảnh báo an toàn | chualanh.net',
      desc: 'Tra cứu thảo mộc Úc theo hệ cơ quan và cảnh báo nghiêm ngặt nhóm độc tính cao.',
      schema: 'MedicalWebPage',
    },
    '/phac-do': {
      title: 'Phác đồ 7 Bước Quân Bình & Thói Quen Nhịp Sinh Học | chualanh.net',
      desc: 'Checklist 7 bước ăn lành – ngủ đủ – thở cơ hoành và phác đồ lối sống hỗ trợ.',
      schema: 'HowTo',
    },
    '/trac-nghiem': {
      title: 'Trắc nghiệm Bữa Ăn Âm – Dương 30 Giây | chualanh.net',
      desc: '5 câu hỏi nhanh nhận diện xu hướng bữa ăn hiện tại và gợi ý thay đổi thực tế.',
      schema: 'WebPage',
    },
  };

  if (staticTopDefaults[cleanPath]) {
    const def = staticTopDefaults[cleanPath];
    const meta: SeoGeoMetadata = {
      id: `seo-static-${cleanPath}`,
      entity_type: 'page',
      entity_slug: cleanPath.replace(/^\//, '') || 'home',
      route_path: cleanPath,
      meta_title: def.title,
      meta_description: def.desc,
      geo_direct_answer: def.desc,
      schema_type: def.schema,
      faq: [],
      llms_txt_priority: 85,
      is_indexable: true,
      updated_at: DEFAULT_STABLE_LASTMOD,
    };
    return {
      status: 200,
      noindex: false,
      meta,
      imageUrl: defaultImage,
      ogType: cleanPath === '/' ? 'website' : 'article',
      jsonLd: buildSchemaJsonLd(cleanOrigin, meta),
    };
  }

  // 7. Unknown route -> True HTTP 404 (never borrow homepage metadata)
  return {
    status: 404,
    noindex: true,
    meta: {
      id: 'seo-not-found',
      entity_type: 'error',
      entity_slug: '404',
      route_path: cleanPath,
      meta_title: 'Không tìm thấy trang (404) | chualanh.net',
      meta_description: 'Đường dẫn bạn yêu cầu không tồn tại hoặc đã được chuyển vị trí trên chualanh.net.',
      geo_direct_answer: '',
      schema_type: 'WebPage',
      faq: [],
      llms_txt_priority: 0,
      is_indexable: false,
      updated_at: DEFAULT_STABLE_LASTMOD,
    },
    imageUrl: defaultImage,
    ogType: 'website',
    jsonLd: null,
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Shared head fragment generator used by BOTH Cloudflare HTMLRewriter (src/worker.ts)
 * and Express dev-server (injectSeoIntoHtml) to guarantee parity across environments.
 */
export function buildSeoHeadAppendHtml(origin: string, resolved: ResolvedRouteSeo): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}${resolved.meta.route_path}`;
  const safeTitle = escapeHtmlAttr(resolved.meta.meta_title);
  const safeDesc = escapeHtmlAttr(resolved.meta.meta_description);
  const safeImg = escapeHtmlAttr(resolved.imageUrl);
  const safeCanonical = escapeHtmlAttr(canonicalUrl);

  const tags: string[] = [];
  if (resolved.noindex) {
    tags.push('<meta name="robots" content="noindex, nofollow" />');
  } else {
    tags.push(`<link rel="canonical" href="${safeCanonical}" />`);
    tags.push(`<meta property="og:url" content="${safeCanonical}" />`);
  }

  tags.push(`<meta property="og:image" content="${safeImg}" />`);
  tags.push('<meta property="og:site_name" content="chualanh.net" />');
  tags.push(`<meta name="twitter:title" content="${safeTitle}" />`);
  tags.push(`<meta name="twitter:description" content="${safeDesc}" />`);

  if (resolved.jsonLd && !resolved.noindex) {
    const safeJsonLd = JSON.stringify(resolved.jsonLd).replace(/</g, '\\u003c');
    tags.push(`<script id="chualanh-jsonld" type="application/ld+json">${safeJsonLd}</script>`);
  }

  return tags.join('\n    ');
}

export function injectSeoIntoHtml(
  html: string,
  origin: string,
  resolved: ResolvedRouteSeo
): string {
  const safeTitle = escapeHtmlAttr(resolved.meta.meta_title);
  const safeDesc = escapeHtmlAttr(resolved.meta.meta_description);
  const injectedHeadTags = buildSeoHeadAppendHtml(origin, resolved);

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

  // Google AdSense Policy Compliance: never run Auto Ads on noindex/non-content screens
  // (/admin/*, /embed/*, or HTTP 404), while keeping it intact on every indexable public page.
  if (resolved.noindex) {
    out = out.replace(
      /\s*<script[^>]*src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^"]*"[^>]*><\/script>/gi,
      ''
    );
  }

  out = out.replace('</head>', `    ${injectedHeadTags}\n  </head>`);
  return out;
}

/**
 * Generates lightweight auto-resizing embed script for reverse Deep Ocean Funnel (/embed.js).
 */
export function generateEmbedScriptJs(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `(function(){
  var ORIGIN = ${JSON.stringify(cleanOrigin)};
  var nodes = document.querySelectorAll('[data-chualanh-embed][data-slug]');
  var iframes = [];
  for (var i = 0; i < nodes.length; i++) {
    var el = nodes[i];
    if (el.getAttribute('data-chualanh-mounted')) continue;
    el.setAttribute('data-chualanh-mounted', '1');
    var kind = el.getAttribute('data-chualanh-embed') === 'article' ? 'bai-viet' : 'thuc-pham';
    var slug = encodeURIComponent(el.getAttribute('data-slug') || '');
    if (!slug) continue;
    var frame = document.createElement('iframe');
    frame.src = ORIGIN + '/embed/' + kind + '/' + slug;
    frame.title = 'Thẻ tri thức chualanh.net';
    frame.loading = 'lazy';
    frame.style.width = '100%';
    frame.style.border = '0';
    frame.style.minHeight = '260px';
    frame.style.borderRadius = '14px';
    frame.style.overflow = 'hidden';
    frame.setAttribute('scrolling', 'no');
    el.innerHTML = '';
    el.appendChild(frame);
    iframes.push(frame);
  }
  window.addEventListener('message', function(ev) {
    if (ev.origin !== ORIGIN || !ev.data || ev.data.type !== 'chualanh:resize') return;
    var h = Number(ev.data.height);
    if (!isFinite(h) || h < 120 || h > 4000) return;
    for (var j = 0; j < iframes.length; j++) {
      if (iframes[j].contentWindow === ev.source) {
        iframes[j].style.height = Math.ceil(h) + 'px';
      }
    }
  });
})();`;
}

