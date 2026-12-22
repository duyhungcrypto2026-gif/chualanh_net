/**
 * Pure Edge Caching primitives:
 * - FNV-1a Weak ETag generator (W/"...") for conditional 304 Not Modified
 * - In-flight coalescer map to prevent thundering-herd DB storms on cache miss
 * - Safe background task runner (runBg) compatible with Workers ExecutionContext & Vitest
 */

export function computeWeakEtag(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const unsigned = hash >>> 0;
  return `W/"${unsigned.toString(16)}-${payload.length.toString(16)}"`;
}

export function matchesIfNoneMatch(ifNoneMatchHeader: string | null | undefined, etag: string): boolean {
  if (!ifNoneMatchHeader) return false;
  const normalizedTarget = etag.trim();
  const candidates = ifNoneMatchHeader.split(',').map((item) => item.trim());
  return candidates.some((token) => token === '*' || token === normalizedTarget || token === normalizedTarget.replace(/^W\//, ''));
}

export interface SingleFlightCoalescer {
  run<T>(key: string, loader: () => Promise<T>): Promise<T>;
  inFlightCount(): number;
}

export function createSingleFlightCoalescer(): SingleFlightCoalescer {
  const inFlight = new Map<string, Promise<unknown>>();

  return {
    async run<T>(key: string, loader: () => Promise<T>): Promise<T> {
      const existing = inFlight.get(key) as Promise<T> | undefined;
      if (existing) {
        return existing;
      }
      const promise = Promise.resolve()
        .then(loader)
        .finally(() => {
          inFlight.delete(key);
        });
      inFlight.set(key, promise);
      return promise;
    },
    inFlightCount(): number {
      return inFlight.size;
    },
  };
}

export function runBg(
  ctx: { waitUntil?: (promise: Promise<unknown>) => void } | undefined | null,
  task: Promise<unknown>
): void {
  const safeTask = task.catch((err) => {
    console.warn('[chualanh.net] Background task failed:', err instanceof Error ? err.message : String(err));
  });
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(safeTask);
  }
}

export function isLocalOrPreviewHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower.endsWith('.local') ||
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-')
  );
}
