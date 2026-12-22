import test from 'node:test';
import assert from 'node:assert/strict';
import { constantTimeEqual, verifyAdminToken } from './auth';
import { auditYmylContent, buildFunnelRedirectUrl, resolveSafeHerbCtaSlug } from './ymyl';
import { evaluateYinYangQuiz } from './quiz';
import { removeVietnameseAccents } from './http';
import { generateLlmsTxt, generateRobotsTxt, generateSitemapXml } from '../modules/seo-geo/domain/generators';
import { createInitialSeedState } from '../data/seedData';
import { searchInMemoryCatalog } from '../modules/search-fts/domain/searchEngine';

test('verifyAdminToken enforces constant-time Bearer token matching', () => {
  assert.equal(constantTimeEqual('secret-token-2026', 'secret-token-2026'), true);
  assert.equal(constantTimeEqual('secret-token-2026', 'secret-token-2027'), false);
  assert.equal(constantTimeEqual('short', 'short-extended'), false);
  assert.equal(constantTimeEqual('', ''), false);

  const validReq = new Request('https://chualanh.net/api/articles', {
    method: 'POST',
    headers: { Authorization: 'Bearer chualanh-admin-999' },
  });
  const missingReq = new Request('https://chualanh.net/api/articles', { method: 'POST' });
  const wrongReq = new Request('https://chualanh.net/api/articles', {
    method: 'POST',
    headers: { Authorization: 'Bearer wrong-token' },
  });

  assert.equal(verifyAdminToken(validReq, 'chualanh-admin-999'), true);
  assert.equal(verifyAdminToken(missingReq, 'chualanh-admin-999'), false);
  assert.equal(verifyAdminToken(wrongReq, 'chualanh-admin-999'), false);
  assert.equal(verifyAdminToken(validReq, ''), false);
});

test('YmylSafetyGuard blocks forbidden medical claims and high_toxicity_risk CTAs', () => {
  const cleanResult = auditYmylContent(
    'Nhai kỹ gạo lứt đỏ giúp hệ tiêu hóa làm việc êm ái và ổn định năng lượng buổi chiều.'
  );
  assert.equal(cleanResult.passed, true);
  assert.equal(cleanResult.flaggedTerms.length, 0);

  const badResult = auditYmylContent(
    'Bài thuốc thần dược này giúp chữa khỏi 100% và bạn có thể bỏ ngay thuốc tây.'
  );
  assert.equal(badResult.passed, false);
  assert.ok(badResult.flaggedTerms.includes('thần dược'));
  assert.ok(badResult.flaggedTerms.includes('chữa khỏi 100%'));
  assert.ok(badResult.flaggedTerms.includes('bỏ ngay thuốc tây'));

  assert.equal(
    resolveSafeHerbCtaSlug({ risk_level: 'high_toxicity_risk', cta_slug: 'mua-hat-mo' }),
    null
  );
  assert.equal(
    resolveSafeHerbCtaSlug({ risk_level: 'low', cta_slug: 'mua-immune-reviver' }),
    'mua-immune-reviver'
  );
});

test('buildFunnelRedirectUrl appends UTM parameters and detects unconfigured placeholders', () => {
  const seed = createInitialSeedState();
  const placeholderDest = seed.funnelDestinations[0];
  const mapping = seed.funnelCtas[0];

  const pending = buildFunnelRedirectUrl(placeholderDest, mapping);
  assert.equal(pending.ok, false);
  assert.equal(pending.isPlaceholder, true);

  const configuredDest = { ...placeholderDest, base_url: 'https://shop.thucduong.vn' };
  const resolved = buildFunnelRedirectUrl(configuredDest, mapping);
  assert.equal(resolved.ok, true);
  assert.ok(resolved.targetUrl?.startsWith('https://shop.thucduong.vn/bo-thuc-pham-cau-5?'));
  assert.ok(resolved.targetUrl?.includes('utm_source=chualanh.net'));
  assert.ok(resolved.targetUrl?.includes('utm_campaign=thuc_pham_cau_5'));

  const unsafeDest = { ...placeholderDest, base_url: 'javascript:alert(1)' };
  assert.equal(buildFunnelRedirectUrl(unsafeDest, mapping).ok, false);
});

test('SEO/GEO generators produce compliant robots.txt, sitemap.xml, and priority-sorted llms.txt', () => {
  const seed = createInitialSeedState();
  const robots = generateRobotsTxt('https://chualanh.net');
  assert.ok(robots.includes('PerplexityBot'));
  assert.ok(robots.includes('Disallow: /admin/'));
  assert.ok(robots.includes('Disallow: /go/'));

  const sitemap = generateSitemapXml('https://chualanh.net', seed.seoMeta);
  assert.ok(sitemap.includes('https://chualanh.net/thuc-pham'));

  const llms = generateLlmsTxt('https://chualanh.net', seed.seoMeta, true);
  assert.ok(llms.includes('Ban Biên Tập chualanh.net'));
  assert.ok(llms.indexOf('/thuc-pham') < llms.indexOf('/duoc-thao-uc'));
});

test('Yin-Yang Quiz & Vietnamese accent-insensitive FTS search work deterministically', () => {
  const yinProfile = evaluateYinYangQuiz([-2, -2, -2, -2, -1]);
  assert.equal(yinProfile.profile, 'strongly_yin');
  assert.equal(yinProfile.ctaSlug, 'mua-thuc-pham-cau-5');

  const yangProfile = evaluateYinYangQuiz([2, 2, 2, 2, 1]);
  assert.equal(yangProfile.profile, 'strongly_yang');

  const balancedProfile = evaluateYinYangQuiz([0, 0, 0, 0, 0]);
  assert.equal(balancedProfile.profile, 'balanced');

  assert.equal(removeVietnameseAccents('Gạo Lứt Đỏ Nguyên Cám'), 'gao lut do nguyen cam');
  const seed = createInitialSeedState();
  const results = searchInMemoryCatalog(seed, 'gao lut');
  assert.ok(results.length >= 2);
  assert.ok(results.some((r) => r.slug === 'gao-lut-do-nguyen-cam'));
});
