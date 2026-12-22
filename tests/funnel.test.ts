import { describe, expect, it } from 'vitest';
import { buildFunnelRedirectUrl } from '../src/shared/ymyl';
import { createInitialSeedState } from '../src/data/seedData';

describe('Deep Ocean Funnel URL Builder (/go/:ctaSlug)', () => {
  it('appends UTM parameters cleanly without breaking existing query strings', () => {
    const seed = createInitialSeedState();
    const baseDest = {
      ...seed.funnelDestinations[0],
      base_url: 'https://shop.thucduong.vn/cua-hang?ref=chualanh_partner&lang=vi',
    };
    const mapping = {
      ...seed.funnelCtas[0],
      path_suffix: '/bo-thuc-pham-cau-5?pack=starter',
    };

    const result = buildFunnelRedirectUrl(baseDest, mapping);
    expect(result.ok).toBe(true);
    expect(result.targetUrl).toBeTruthy();

    const parsed = new URL(result.targetUrl!);
    expect(parsed.origin).toBe('https://shop.thucduong.vn');
    expect(parsed.pathname).toBe('/cua-hang/bo-thuc-pham-cau-5');
    expect(parsed.searchParams.get('ref')).toBe('chualanh_partner');
    expect(parsed.searchParams.get('lang')).toBe('vi');
    expect(parsed.searchParams.get('pack')).toBe('starter');
    expect(parsed.searchParams.get('utm_source')).toBe('chualanh.net');
    expect(parsed.searchParams.get('utm_medium')).toBe('editorial_funnel');
    expect(parsed.searchParams.get('utm_campaign')).toBe(mapping.utm_campaign);
    expect(parsed.searchParams.get('utm_content')).toBe(mapping.utm_content);
  });

  it('detects unconfigured bracket placeholders and blocks unsafe schemes', () => {
    const seed = createInitialSeedState();
    const placeholder = seed.funnelDestinations[0];
    const mapping = seed.funnelCtas[0];

    const pending = buildFunnelRedirectUrl(placeholder, mapping);
    expect(pending.ok).toBe(false);
    expect(pending.isPlaceholder).toBe(true);

    const jsScheme = buildFunnelRedirectUrl(
      { ...placeholder, base_url: 'javascript:alert(1)' },
      mapping
    );
    expect(jsScheme.ok).toBe(false);
    expect(jsScheme.isPlaceholder).toBe(false);

    const loopback = buildFunnelRedirectUrl(
      { ...placeholder, base_url: 'http://127.0.0.1:8080/internal' },
      mapping
    );
    expect(loopback.ok).toBe(false);
  });
});
