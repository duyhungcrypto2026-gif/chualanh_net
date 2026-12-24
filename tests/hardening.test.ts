import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  auditYmylContent,
  buildFunnelRedirectUrl,
  extractSafeRefererPath,
  isBotUserAgent,
} from '../src/shared/ymyl';
import {
  detectImageMagicBytes,
  isValidR2ObjectKey,
  validateR2Upload,
} from '../src/modules/media-r2/domain/mediaRules';
import { ensureUniqueSlug } from '../src/modules/ai-content-factory/domain/pipeline';

describe('Security Hardening, Magic-Byte Validation & API Contract Parity', () => {
  it('blocks YMYL spacing, punctuation, and Unicode bypass attempts', () => {
    const bypass1 = auditYmylContent('Phương pháp này chữa   khỏi  100 % mọi bệnh mãn tính.');
    expect(bypass1.passed).toBe(false);

    const bypass2 = auditYmylContent('Người bệnh có thể bỏ... thuốc   tây ngay hôm nay!');
    expect(bypass2.passed).toBe(false);

    const bypass3 = auditYmylContent('Bài chia sẻ chuẩn từ Lương   Trùng   Hưng.');
    expect(bypass3.passed).toBe(false);

    const safe = auditYmylContent(
      'Ăn cơm gạo lứt nhai kỹ giúp hỗ trợ tiêu hóa nhẹ nhàng và luôn đồng hành cùng tư vấn bác sĩ.'
    );
    expect(safe.passed).toBe(true);
  });

  it('rejects spoofed files (e.g. .exe renamed to .jpg) via 12-byte magic signature inspection', () => {
    // Windows MZ PE executable header masquerading as image/jpeg
    const fakeExeAsJpg = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
    expect(detectImageMagicBytes(fakeExeAsJpg)).toBeNull();
    expect(validateR2Upload('image/jpeg', fakeExeAsJpg.byteLength, fakeExeAsJpg).ok).toBe(false);

    // Valid PNG magic signature
    const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    expect(detectImageMagicBytes(validPng)).toBe('image/png');
    expect(validateR2Upload('image/png', validPng.byteLength, validPng)).toEqual({
      ok: true,
      extension: 'png',
      detectedMime: 'image/png',
    });

    // Valid PNG bytes mislabeled as image/jpeg must be rejected
    expect(validateR2Upload('image/jpeg', validPng.byteLength, validPng).ok).toBe(false);

    // Enforce strict uploads/ prefix on R2 keys
    expect(isValidR2ObjectKey('private/secret.png')).toBe(false);
    expect(isValidR2ObjectKey('uploads/article/1700000000-test.png')).toBe(true);
  });

  it('filters bots, strips sensitive query strings from Referer, and preserves query on funnel redirect', () => {
    expect(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isBotUserAgent('curl/8.5.0')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15')).toBe(
      false
    );

    expect(extractSafeRefererPath('https://chualanh.net/thuc-pham/gao-lut?token=secret&fbclid=123')).toBe(
      '/thuc-pham/gao-lut'
    );
    expect(extractSafeRefererPath('not-a-valid-url')).toBe('/');

    const resolved = buildFunnelRedirectUrl(
      {
        id: 'dest-1',
        code: 'SHOP_TD',
        label: 'Shop Thực dưỡng',
        base_url: 'https://shop.example.com/san-pham?ref=partner',
        default_utm_source: 'chualanh.net',
        default_utm_medium: 'editorial_funnel',
        description: '',
        is_active: true,
        updated_at: '2026-12-20T00:00:00Z',
      },
      {
        id: 'cta-1',
        cta_slug: 'mua-thuc-pham-cau-5',
        destination_id: 'dest-1',
        path_suffix: '/gao-lut?pack=combo',
        utm_campaign: 'cau-5',
        utm_content: 'cta-box',
        headline: 'Test',
        subcopy: 'Test',
        button_label: 'Xem',
        entity_type: 'food',
        is_enabled: true,
      }
    );
    expect(resolved.ok).toBe(true);
    expect(resolved.targetUrl).toContain('ref=partner');
    expect(resolved.targetUrl).toContain('pack=combo');
    expect(resolved.targetUrl).toContain('utm_source=chualanh.net');
  });

  it('prevents AI slug collisions via ensureUniqueSlug', () => {
    const existing = ['thuc-duong-buoi-sang', 'thuc-duong-buoi-sang-2'];
    expect(ensureUniqueSlug('thuc-duong-buoi-sang', existing)).toBe('thuc-duong-buoi-sang-3');
    expect(ensureUniqueSlug('tra-gao-lut', existing)).toBe('tra-gao-lut');
  });

  it('API Contract Parity: every endpoint called by src/web/services/api.ts exists in src/worker.ts', () => {
    const apiClientSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/web/services/api.ts'), 'utf-8');
    const mainWorkerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/worker.ts'), 'utf-8');
    const contentFactoryWorkerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/modules/content-factory/workerRoutes.ts'),
      'utf-8'
    );
    expect(mainWorkerSrc.includes('handleAdminContentFactoryRoute')).toBe(true);
    const workerSrc = `${mainWorkerSrc}\n${contentFactoryWorkerSrc}`;

    // Extract all static/template API paths from api.ts
    const rawMatches = apiClientSrc.match(/['"`]\/api\/[^'"`?]+/g) || [];
    const normalizedPaths = Array.from(
      new Set(
        rawMatches.map((m) =>
          m
            .slice(1)
            .replace(/\$\{encodeURIComponent\([^)]+\)\}/g, ':param')
            .replace(/\/+$/, '')
        )
      )
    );

    expect(normalizedPaths.length).toBeGreaterThan(15);

    for (const apiPath of normalizedPaths) {
      if (apiPath.includes(':param')) {
        const prefix = apiPath.split(':param')[0];
        const suffix = apiPath.split(':param')[1] || '';
        const foundPrefix = workerSrc.includes(prefix);
        const foundRegex =
          suffix &&
          workerSrc.includes(prefix.replace(/\//g, '\\/')) &&
          workerSrc.includes(suffix.replace(/\//g, '\\/'));
        expect(
          foundPrefix || Boolean(foundRegex),
          `Missing Worker handler for dynamic API route: ${apiPath}`
        ).toBe(true);
      } else {
        expect(
          workerSrc.includes(`'${apiPath}'`) || workerSrc.includes(`"${apiPath}"`),
          `Missing Worker handler for static API route: ${apiPath}`
        ).toBe(true);
      }
    }
  });
});
