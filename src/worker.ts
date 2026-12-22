import type { Env } from './shared/env';
import { verifyAdminToken } from './shared/auth';
import { buildCorsHeaders, jsonResponse, removeVietnameseAccents, textResponse } from './shared/http';
import { getOrSetCache, invalidateCacheKeys } from './shared/kvCache';
import { auditYmylContent, buildFunnelRedirectUrl, resolveSafeHerbCtaSlug } from './shared/ymyl';
import {
  buildSchemaJsonLd,
  generateLlmsTxt,
  generateRobotsTxt,
  generateSitemapXml,
} from './modules/seo-geo/domain/generators';
import type {
  AustralianHerb,
  FunnelCtaMapping,
  FunnelDestination,
  SeoGeoMetadata,
} from './shared/types';

/**
 * Cloudflare Workers Composition Root for chualanh.net
 * Pure Web Standards (D1 + KV + R2 + ASSETS + HTMLRewriter + Cron).
 * Zero Node.js built-in imports (fs/path/os).
 */

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function isMutationMethod(method: string): boolean {
  return method === 'POST' || method === 'PUT' || method === 'DELETE' || method === 'PATCH';
}

async function loadSeoEntriesFromD1(env: Env): Promise<SeoGeoMetadata[]> {
  const rows = await env.DB.prepare(
    'SELECT id, entity_type, entity_slug, route_path, meta_title, meta_description, geo_direct_answer, schema_type, faq_json, llms_txt_priority, is_indexable, updated_at FROM seo_geo_metadata ORDER BY llms_txt_priority DESC'
  ).all<Record<string, unknown>>();

  return rows.results.map((r) => ({
    id: String(r.id),
    entity_type: String(r.entity_type),
    entity_slug: String(r.entity_slug),
    route_path: String(r.route_path),
    meta_title: String(r.meta_title),
    meta_description: String(r.meta_description),
    geo_direct_answer: String(r.geo_direct_answer),
    schema_type: String(r.schema_type),
    faq: JSON.parse(String(r.faq_json || '[]')),
    llms_txt_priority: Number(r.llms_txt_priority || 50),
    is_indexable: Number(r.is_indexable) === 1,
    updated_at: String(r.updated_at || new Date().toISOString()),
  }));
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const cors = buildCorsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    // 1. SEO & GEO Edge Routes (KV Cached 12h)
    if (pathname === '/robots.txt') {
      const { data } = await getOrSetCache(env.KV, 'seo:robots', 43200, async () =>
        generateRobotsTxt(url.origin)
      );
      return textResponse(data, 'text/plain; charset=utf-8');
    }

    if (pathname === '/sitemap.xml') {
      const { data } = await getOrSetCache(env.KV, 'seo:sitemap', 43200, async () => {
        const entries = await loadSeoEntriesFromD1(env);
        return generateSitemapXml(url.origin, entries);
      });
      return textResponse(data, 'application/xml; charset=utf-8');
    }

    if (pathname === '/llms.txt' || pathname === '/llms-full.txt') {
      const full = pathname === '/llms-full.txt';
      const cacheKey = full ? 'seo:llms-full' : 'seo:llms';
      const { data } = await getOrSetCache(env.KV, cacheKey, 43200, async () => {
        const entries = await loadSeoEntriesFromD1(env);
        return generateLlmsTxt(url.origin, entries, full);
      });
      return textResponse(data, 'text/markdown; charset=utf-8');
    }

    // 2. Deep Ocean Funnel Edge Redirector: GET /go/:ctaSlug
    if (pathname.startsWith('/go/') && request.method === 'GET') {
      const ctaSlug = decodeURIComponent(pathname.slice('/go/'.length)).trim();
      const mappingRow = await env.DB.prepare(
        'SELECT * FROM funnel_cta_mappings WHERE cta_slug = ? AND is_enabled = 1 LIMIT 1'
      )
        .bind(ctaSlug)
        .first<Record<string, unknown>>();

      if (!mappingRow) {
        return jsonResponse({ error: 'Không tìm thấy liên kết phễu phù hợp.' }, 404, cors);
      }

      const destRow = await env.DB.prepare(
        'SELECT * FROM funnel_destinations WHERE id = ? LIMIT 1'
      )
        .bind(mappingRow.destination_id)
        .first<Record<string, unknown>>();

      if (!destRow) {
        return jsonResponse({ error: 'Đích bán hàng chưa được cấu hình.' }, 404, cors);
      }

      const destination: FunnelDestination = {
        id: String(destRow.id),
        code: String(destRow.code),
        label: String(destRow.label),
        base_url: String(destRow.base_url),
        default_utm_source: String(destRow.default_utm_source || 'chualanh.net'),
        default_utm_medium: String(destRow.default_utm_medium || 'editorial_funnel'),
        description: String(destRow.description || ''),
        is_active: Number(destRow.is_active) === 1,
        updated_at: String(destRow.updated_at || ''),
      };

      const mapping: FunnelCtaMapping = {
        id: String(mappingRow.id),
        cta_slug: String(mappingRow.cta_slug),
        destination_id: String(mappingRow.destination_id),
        path_suffix: String(mappingRow.path_suffix || ''),
        utm_campaign: String(mappingRow.utm_campaign || ''),
        utm_content: String(mappingRow.utm_content || ''),
        headline: String(mappingRow.headline || ''),
        subcopy: String(mappingRow.subcopy || ''),
        button_label: String(mappingRow.button_label || ''),
        entity_type: String(mappingRow.entity_type || ''),
        is_enabled: Number(mappingRow.is_enabled) === 1,
      };

      const resolved = buildFunnelRedirectUrl(destination, mapping);
      if (!resolved.ok || !resolved.targetUrl) {
        return jsonResponse(
          {
            status: 'pending_configuration',
            cta_slug: ctaSlug,
            destination: destination.label,
            message: resolved.reason,
          },
          200,
          cors
        );
      }

      // Record click asynchronously with ctx.waitUntil so redirect latency stays near 0ms
      const ua = request.headers.get('User-Agent') || '';
      const uaGroup = /mobile|android|iphone/i.test(ua) ? 'mobile' : 'desktop';
      const refPath = request.headers.get('Referer') || '/';

      ctx.waitUntil(
        env.DB.prepare(
          'INSERT INTO funnel_click_events (id, cta_slug, destination_id, referrer_path, user_agent_group) VALUES (?, ?, ?, ?, ?)'
        )
          .bind(crypto.randomUUID(), ctaSlug, destination.id, refPath, uaGroup)
          .run()
      );

      return Response.redirect(resolved.targetUrl, 302);
    }

    // 3. R2 Media Public Serving: GET /api/files/:key
    if (pathname.startsWith('/api/files/') && request.method === 'GET') {
      const objectKey = decodeURIComponent(pathname.slice('/api/files/'.length));
      if (!objectKey || objectKey.includes('..')) {
        return jsonResponse({ error: 'Khóa tệp không hợp lệ.' }, 400, cors);
      }
      const object = await env.R2.get(objectKey);
      if (!object) {
        return jsonResponse({ error: 'Không tìm thấy tệp trên R2.' }, 404, cors);
      }
      return new Response(object.body, {
        status: 200,
        headers: {
          'Content-Type': object.httpMetadata?.contentType || 'application/octet-stream',
          'ETag': object.httpEtag,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // 4. Centralized Admin Bearer Token Gate for all API mutations & /api/upload
    if (pathname.startsWith('/api/')) {
      if (pathname === '/api/auth/verify' && request.method === 'POST') {
        const verified = verifyAdminToken(request, env.ADMIN_TOKEN);
        if (!verified) {
          return jsonResponse({ authenticated: false, error: 'Mã ADMIN_TOKEN không hợp lệ.' }, 401, cors);
        }
        return jsonResponse({ authenticated: true, role: 'editorial_admin' }, 200, cors);
      }

      if (isMutationMethod(request.method) || pathname.startsWith('/api/admin/')) {
        if (!verifyAdminToken(request, env.ADMIN_TOKEN)) {
          return jsonResponse(
            { error: 'Yêu cầu xác thực Authorization: Bearer <ADMIN_TOKEN> hợp lệ.' },
            401,
            cors
          );
        }
      }

      // POST /api/upload -> R2 bucket chualanh-r2
      if (pathname === '/api/upload' && request.method === 'POST') {
        const formData = await request.formData();
        const file = formData.get('file');
        const entityType = String(formData.get('entity_type') || 'article').replace(/[^a-z0-9_-]/gi, '');
        const altText = String(formData.get('alt_text') || '');

        if (!(file instanceof File)) {
          return jsonResponse({ error: 'Thiếu tệp ảnh tải lên.' }, 400, cors);
        }
        if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
          return jsonResponse({ error: 'Chỉ hỗ trợ định dạng JPG, PNG, WEBP, AVIF.' }, 400, cors);
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          return jsonResponse({ error: 'Dung lượng ảnh tối đa là 5MB.' }, 400, cors);
        }

        const ext = file.type.split('/')[1] === 'jpeg' ? 'jpg' : file.type.split('/')[1];
        const key = `uploads/${entityType}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
        await env.R2.put(key, await file.arrayBuffer(), {
          httpMetadata: {
            contentType: file.type,
            cacheControl: 'public, max-age=31536000, immutable',
          },
        });

        const publicUrl = `/api/files/${key}`;
        await env.DB.prepare(
          'INSERT INTO r2_media_assets (id, object_key, public_url, entity_type, mime_type, size_bytes, alt_text) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
          .bind(crypto.randomUUID(), key, publicUrl, entityType, file.type, file.size, altText)
          .run();

        return jsonResponse({ key, url: publicUrl, size_bytes: file.size }, 201, cors);
      }

      // Catalog Foods (KV Cache-Aside)
      if (pathname === '/api/foods' && request.method === 'GET') {
        const classification = url.searchParams.get('classification') || 'all';
        const cacheKey = `foods:list:${classification}`;
        const result = await getOrSetCache(env.KV, cacheKey, 900, async () => {
          const stmt =
            classification === 'all'
              ? env.DB.prepare('SELECT * FROM food_items ORDER BY classification, name')
              : env.DB.prepare('SELECT * FROM food_items WHERE classification = ? ORDER BY name').bind(
                  classification
                );
          const { results } = await stmt.all();
          return results;
        });
        return jsonResponse({ source: result.source, items: result.data }, 200, cors);
      }

      // Catalog Australian Herbs (enforces high_toxicity_risk CTA blocking)
      if (pathname === '/api/herbs' && request.method === 'GET') {
        const result = await getOrSetCache(env.KV, 'herbs:list', 900, async () => {
          const { results } = await env.DB.prepare(
            'SELECT * FROM australian_herbs ORDER BY risk_level, name'
          ).all<AustralianHerb>();
          return results.map((herb) => ({
            ...herb,
            cta_slug: resolveSafeHerbCtaSlug(herb),
          }));
        });
        return jsonResponse({ source: result.source, items: result.data }, 200, cors);
      }

      // Protocols & Conditions
      if (pathname === '/api/protocols' && request.method === 'GET') {
        const result = await getOrSetCache(env.KV, 'protocols:list', 1200, async () => {
          const protocols = await env.DB.prepare('SELECT * FROM healing_protocols').all<Record<string, unknown>>();
          const steps = await env.DB.prepare(
            'SELECT * FROM protocol_steps ORDER BY protocol_id, step_number ASC'
          ).all<Record<string, unknown>>();
          return protocols.results.map((p) => ({
            ...p,
            steps: steps.results.filter((s) => s.protocol_id === p.id),
          }));
        });
        return jsonResponse({ source: result.source, items: result.data }, 200, cors);
      }

      if (pathname === '/api/conditions' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM health_conditions').all();
        return jsonResponse({ source: 'D1_DATABASE', items: results }, 200, cors);
      }

      // Editorial Articles
      if (pathname === '/api/articles' && request.method === 'GET') {
        const result = await getOrSetCache(env.KV, 'articles:published', 600, async () => {
          const { results } = await env.DB.prepare(
            `SELECT a.*, c.name as category_name, au.display_name as author_name
             FROM articles a
             JOIN article_categories c ON c.id = a.category_id
             JOIN authors au ON au.id = a.author_id
             WHERE a.status = 'published'
             ORDER BY a.published_at DESC`
          ).all<Record<string, unknown>>();
          return results.map((r) => ({
            ...r,
            micro_habit_swap: JSON.parse(String(r.micro_habit_swap_json || '{}')),
            ymyl_verified: Number(r.ymyl_verified) === 1,
          }));
        });
        return jsonResponse({ source: result.source, items: result.data }, 200, cors);
      }

      // Vietnamese Accent-Insensitive FTS5 Search
      if (pathname === '/api/search' && request.method === 'GET') {
        const q = removeVietnameseAccents(url.searchParams.get('q') || '');
        if (!q) {
          return jsonResponse({ query: '', items: [] }, 200, cors);
        }
        const ftsQuery = q
          .split(' ')
          .filter(Boolean)
          .map((t) => `${t}*`)
          .join(' ');
        const { results } = await env.DB.prepare(
          'SELECT entity_id, entity_type, slug, title, excerpt FROM search_index_fts WHERE search_index_fts MATCH ? LIMIT 20'
        )
          .bind(ftsQuery)
          .all();
        return jsonResponse({ query: q, items: results }, 200, cors);
      }

      // Admin Funnel Destinations Update (Single source of truth)
      if (pathname.startsWith('/api/funnel/destinations/') && request.method === 'PUT') {
        const id = pathname.split('/').pop() || '';
        const body = (await request.json()) as Partial<FunnelDestination>;
        const ymylCheck = auditYmylContent(`${body.label || ''} ${body.description || ''}`);
        if (!ymylCheck.passed) {
          return jsonResponse({ error: ymylCheck.notes }, 400, cors);
        }

        await env.DB.prepare(
          'UPDATE funnel_destinations SET label = ?, base_url = ?, default_utm_source = ?, default_utm_medium = ?, description = ?, is_active = ?, updated_at = datetime(\'now\') WHERE id = ?'
        )
          .bind(
            body.label,
            body.base_url,
            body.default_utm_source || 'chualanh.net',
            body.default_utm_medium || 'editorial_funnel',
            body.description || '',
            body.is_active ? 1 : 0,
            id
          )
          .run();

        invalidateCacheKeys(env.KV, ctx, ['seo:llms', 'seo:llms-full']);
        return jsonResponse({ updated: true, id }, 200, cors);
      }

      return jsonResponse({ error: 'API route not found' }, 404, cors);
    }

    // 5. Static Assets + Smart SPA Fallback with HTMLRewriter Dynamic SEO & JSON-LD Injection
    const assetResponse = await env.ASSETS.fetch(request);
    if (assetResponse.status !== 404) {
      return assetResponse;
    }

    const indexUrl = new URL('/index.html', url.origin);
    const spaResponse = await env.ASSETS.fetch(new Request(indexUrl, request));

    try {
      const seoEntries = await loadSeoEntriesFromD1(env);
      const matched = seoEntries.find((entry) => entry.route_path === pathname) || seoEntries[0];
      if (!matched) {
        return spaResponse;
      }

      const canonicalUrl = `${url.origin}${matched.route_path}`;
      const jsonLd = JSON.stringify(buildSchemaJsonLd(url.origin, matched)).replace(/</g, '\\u003c');
      return new HTMLRewriter()
        .on('title', {
          element(el) {
            el.setInnerContent(matched.meta_title);
          },
        })
        .on('meta[name="description"]', {
          element(el) {
            el.setAttribute('content', matched.meta_description);
          },
        })
        .on('meta[property="og:title"]', {
          element(el) {
            el.setAttribute('content', matched.meta_title);
          },
        })
        .on('meta[property="og:description"]', {
          element(el) {
            el.setAttribute('content', matched.meta_description);
          },
        })
        .on('head', {
          element(el) {
            el.append(
              `<link rel="canonical" href="${canonicalUrl}" />` +
                `<meta property="og:url" content="${canonicalUrl}" />` +
                `<meta property="og:site_name" content="chualanh.net" />` +
                `<meta name="twitter:title" content="${matched.meta_title.replace(/"/g, '&quot;')}" />` +
                `<meta name="twitter:description" content="${matched.meta_description.replace(/"/g, '&quot;')}" />` +
                `<script type="application/ld+json">${jsonLd}</script>`,
              { html: true }
            );
          },
        })
        .transform(spaResponse);
    } catch {
      return spaResponse;
    }
  },

  async scheduled(_event: ScheduledEvent, env: Env, _ctx: ExecutionContext): Promise<void> {
    // Daily 01:00 UTC Cron: Picks up 1 queued AI editorial job for grounded review drafting
    const queued = await env.DB.prepare(
      "SELECT id FROM ai_editorial_jobs WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1"
    ).first<{ id: string }>();

    if (!queued || !env.GEMINI_API_KEY) {
      return;
    }

    await env.DB.prepare(
      "INSERT INTO ai_job_step_logs (id, job_id, step_order, step_name, status, output_summary) VALUES (?, ?, 0, 'cron_trigger', 'ok', 'Cron 01:00 UTC đã tiếp nhận job từ hàng đợi D1.')"
    )
      .bind(crypto.randomUUID(), queued.id)
      .run();
  },
};
