import { describe, expect, it } from 'vitest';
import {
  buildSchemaJsonLd,
  buildSeoHeadAppendHtml,
  generateAdsTxt,
  generateLlmsFullDigest,
  generateLlmsTxt,
  generateRobotsTxt,
  generateSitemapXml,
  GOOGLE_ADSENSE_CLIENT_ID,
  injectSeoIntoHtml,
  LEGACY_ROUTE_REDIRECTS,
  resolveSeoForRoute,
} from '../src/modules/seo-geo/domain/generators';
import { createInitialSeedState } from '../src/data/seedData';

const FORBIDDEN_EXTERNAL_IDENTITIES = [
  'lương trùng hưng',
  'trần ngọc tài',
  'công hầu',
  'clb100',
  'youtube.com',
];

describe('SEO & GEO Generators (/llms.txt, JSON-LD, sitemap.xml, robots.txt, 404/noindex)', () => {
  it('generates valid /llms.txt and /llms-full.txt attributed exclusively to Ban Biên Tập chualanh.net', () => {
    const seed = createInitialSeedState();
    const llms = generateLlmsTxt('https://chualanh.net', seed.seoMeta, false);
    const llmsFull = generateLlmsFullDigest('https://chualanh.net', seed);

    expect(llms).toContain('Ban Biên Tập chualanh.net');
    expect(llms).toContain('Ăn lành – Ngủ đủ – Tập đều – Sống vui');
    expect(llms.indexOf('/thuc-pham')).toBeLessThan(llms.indexOf('/duoc-thao-uc'));
    expect(llmsFull).toContain('CẢNH BÁO ĐỘC TÍNH CAO');

    const combinedLower = `${llms}\n${llmsFull}`.toLowerCase();
    for (const forbidden of FORBIDDEN_EXTERNAL_IDENTITIES) {
      expect(combinedLower).not.toContain(forbidden);
    }
  });

  it('builds structured Schema.org JSON-LD graph without fabricated Product/Offer on herbs', () => {
    const seed = createInitialSeedState();
    const homeResolved = resolveSeoForRoute('https://chualanh.net', '/', seed);
    expect(homeResolved.status).toBe(200);
    expect(homeResolved.noindex).toBe(false);
    expect(homeResolved.jsonLd).not.toBeNull();

    const jsonLdStr = JSON.stringify(homeResolved.jsonLd);
    const graph = homeResolved.jsonLd!['@graph'] as Array<Record<string, unknown>>;

    expect(homeResolved.jsonLd!['@context']).toBe('https://schema.org');
    expect(Array.isArray(graph)).toBe(true);
    expect(graph.some((node) => node['@type'] === 'Organization')).toBe(true);
    expect(graph.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);
    expect(graph.some((node) => node['@type'] === 'FAQPage')).toBe(true);
    expect(jsonLdStr).toContain('Ban Biên Tập chualanh.net');

    for (const forbidden of FORBIDDEN_EXTERNAL_IDENTITIES) {
      expect(jsonLdStr.toLowerCase()).not.toContain(forbidden);
    }

    // All herbs (including low-risk and high-toxicity) must use MedicalWebPage with ZERO fabricated Offer/InStock
    for (const herb of seed.herbs) {
      const herbSeo = resolveSeoForRoute('https://chualanh.net', `/duoc-thao-uc/${herb.slug}`, seed);
      expect(herbSeo.status).toBe(200);
      const herbJson = JSON.stringify(herbSeo.jsonLd);
      expect(herbJson).not.toContain('"Offer"');
      expect(herbJson).not.toContain('InStock');
      const herbGraph = herbSeo.jsonLd!['@graph'] as Array<Record<string, unknown>>;
      expect(herbGraph.some((node) => node['@type'] === 'Product')).toBe(false);
      expect(herbGraph.some((node) => node['@type'] === 'MedicalWebPage')).toBe(true);
    }

    // Direct buildSchemaJsonLd check for HowTo protocol
    const proto = seed.protocols[0];
    const howToJsonLd = buildSchemaJsonLd('https://chualanh.net', seed.seoMeta[0], {
      protocol: proto,
    });
    const howToGraph = howToJsonLd['@graph'] as Array<Record<string, unknown>>;
    expect(howToGraph.some((node) => node['@type'] === 'HowTo')).toBe(true);
  });

  it('returns true HTTP 404 + noindex for unknown routes, noindex for /admin, and 301 map for legacy URLs', () => {
    const seed = createInitialSeedState();

    const notFound = resolveSeoForRoute('https://chualanh.net', '/duong-dan-khong-ton-tai', seed);
    expect(notFound.status).toBe(404);
    expect(notFound.noindex).toBe(true);
    expect(notFound.jsonLd).toBeNull();
    expect(notFound.meta.meta_title).toContain('404');

    const adminSeo = resolveSeoForRoute('https://chualanh.net', '/admin/funnel', seed);
    expect(adminSeo.status).toBe(200);
    expect(adminSeo.noindex).toBe(true);
    expect(adminSeo.jsonLd).toBeNull();

    const trustSeo = resolveSeoForRoute('https://chualanh.net', '/gioi-thieu', seed);
    expect(trustSeo.status).toBe(200);
    expect(trustSeo.noindex).toBe(false);

    expect(LEGACY_ROUTE_REDIRECTS['/quiz-am-duong']).toBe('/trac-nghiem');
    expect(LEGACY_ROUTE_REDIRECTS['/cau-3-cau-5']).toBe('/thuc-pham');
  });

  it('guarantees HTMLRewriter and Express head injection parity via buildSeoHeadAppendHtml', () => {
    const seed = createInitialSeedState();
    const resolved = resolveSeoForRoute('https://chualanh.net', '/thuc-pham', seed);
    const fragment = buildSeoHeadAppendHtml('https://chualanh.net', resolved);
    const baseHtml =
      '<!doctype html><html><head><title>Default</title><meta name="description" content="x" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /><meta property="og:type" content="website" /></head><body></body></html>';
    const injected = injectSeoIntoHtml(baseHtml, 'https://chualanh.net', resolved);

    expect(fragment).toContain('<link rel="canonical" href="https://chualanh.net/thuc-pham" />');
    expect(fragment).toContain('application/ld+json');
    expect(injected).toContain(fragment);
    const escapedTitle = resolved.meta.meta_title.replace(/&/g, '&amp;');
    expect(injected).toContain(`<title>${escapedTitle}</title>`);

    const notFound = resolveSeoForRoute('https://chualanh.net', '/404-test', seed);
    const nfFragment = buildSeoHeadAppendHtml('https://chualanh.net', notFound);
    expect(nfFragment).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(nfFragment).not.toContain('rel="canonical"');
  });

  it('generates compliant robots.txt and D1-snapshot sitemap.xml including Trust and detail routes', () => {
    const seed = createInitialSeedState();
    const robots = generateRobotsTxt('https://chualanh.net');
    const sitemap = generateSitemapXml('https://chualanh.net', seed.seoMeta, seed);

    expect(robots).toContain('User-agent: Mediapartners-Google');
    expect(robots).toContain('User-agent: PerplexityBot');
    expect(robots).toContain('User-agent: OAI-SearchBot');
    expect(robots).toContain('Disallow: /admin/');
    expect(robots).toContain('Disallow: /go/');
    expect(sitemap).toContain('<loc>https://chualanh.net/thuc-pham</loc>');
    expect(sitemap).toContain('<loc>https://chualanh.net/gioi-thieu</loc>');
    expect(sitemap).toContain('<loc>https://chualanh.net/quy-trinh-bien-tap</loc>');
    expect(sitemap).not.toContain('/admin');
  });

  it('integrates Google AdSense cleanly: valid ads.txt, active on public SEO routes, stripped on noindex routes', () => {
    const seed = createInitialSeedState();
    const adsTxt = generateAdsTxt();
    expect(adsTxt.trim()).toBe('google.com, pub-3870700037968322, DIRECT, f08c47fec0942fa0');

    const baseHtml = `<!doctype html><html><head><title>Default</title><meta name="description" content="x" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /><meta property="og:type" content="website" /><meta name="google-adsense-account" content="${GOOGLE_ADSENSE_CLIENT_ID}" /><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${GOOGLE_ADSENSE_CLIENT_ID}" crossorigin="anonymous"></script></head><body></body></html>`;

    const publicResolved = resolveSeoForRoute('https://chualanh.net', '/thuc-pham', seed);
    const publicHtml = injectSeoIntoHtml(baseHtml, 'https://chualanh.net', publicResolved);
    expect(publicHtml).toContain(
      `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${GOOGLE_ADSENSE_CLIENT_ID}`
    );
    expect(publicHtml).toContain(`name="google-adsense-account" content="${GOOGLE_ADSENSE_CLIENT_ID}"`);

    const adminResolved = resolveSeoForRoute('https://chualanh.net', '/admin/articles', seed);
    const adminHtml = injectSeoIntoHtml(baseHtml, 'https://chualanh.net', adminResolved);
    expect(adminHtml).not.toContain('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
    expect(adminHtml).toContain('<meta name="robots" content="noindex, nofollow" />');

    const notFoundResolved = resolveSeoForRoute('https://chualanh.net', '/khong-ton-tai', seed);
    const notFoundHtml = injectSeoIntoHtml(baseHtml, 'https://chualanh.net', notFoundResolved);
    expect(notFoundHtml).not.toContain('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
  });
});
