import { describe, expect, it } from 'vitest';
import {
  computeWeakEtag,
  createSingleFlightCoalescer,
  isLocalOrPreviewHost,
  matchesIfNoneMatch,
} from '../src/shared/edgeCache';

describe('Edge Cache Helpers (Weak ETag & Anti-Thundering Herd)', () => {
  it('computes deterministic Weak ETags and matches If-None-Match headers', () => {
    const payload = JSON.stringify({ items: [{ id: '1', name: 'Gạo lứt đỏ' }] });
    const etagA = computeWeakEtag(payload);
    const etagB = computeWeakEtag(payload);
    const etagOther = computeWeakEtag(JSON.stringify({ items: [] }));

    expect(etagA).toMatch(/^W\/"[a-z0-9]+-[a-z0-9]+"$/);
    expect(etagA).toBe(etagB);
    expect(etagA).not.toBe(etagOther);

    expect(matchesIfNoneMatch(etagA, etagA)).toBe(true);
    expect(matchesIfNoneMatch(`"old", ${etagA}`, etagA)).toBe(true);
    expect(matchesIfNoneMatch('*', etagA)).toBe(true);
    expect(matchesIfNoneMatch(etagOther, etagA)).toBe(false);
    expect(matchesIfNoneMatch(null, etagA)).toBe(false);
  });

  it('coalesces concurrent loads for the same cache key into a single loader invocation', async () => {
    const coalesce = createSingleFlightCoalescer();
    let loaderCalls = 0;

    const loader = async () => {
      loaderCalls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return { ok: true, count: loaderCalls };
    };

    const [r1, r2, r3] = await Promise.all([
      coalesce.run('herbs:list', loader),
      coalesce.run('herbs:list', loader),
      coalesce.run('herbs:list', loader),
    ]);

    expect(loaderCalls).toBe(1);
    expect(r1).toEqual(r2);
    expect(r2).toEqual(r3);

    // Subsequent call after completion triggers a fresh load
    const r4 = await coalesce.run('herbs:list', loader);
    expect(loaderCalls).toBe(2);
    expect(r4.count).toBe(2);
  });

  it('correctly distinguishes localhost/preview hosts from production domains', () => {
    expect(isLocalOrPreviewHost('localhost')).toBe(true);
    expect(isLocalOrPreviewHost('127.0.0.1')).toBe(true);
    expect(isLocalOrPreviewHost('chualanh.net')).toBe(false);
  });
});
