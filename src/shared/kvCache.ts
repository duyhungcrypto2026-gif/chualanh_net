export interface CacheResult<T> {
  source: 'KV_CACHE' | 'D1_DATABASE';
  data: T;
}

export async function getOrSetCache<T>(
  kv: KVNamespace | undefined,
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<CacheResult<T>> {
  if (kv) {
    const cached = (await kv.get(key, { type: 'json' })) as T | null;
    if (cached !== null && cached !== undefined) {
      return { source: 'KV_CACHE', data: cached };
    }
  }

  const data = await loader();

  if (kv) {
    await kv.put(key, JSON.stringify(data), { expirationTtl: ttlSeconds });
  }

  return { source: 'D1_DATABASE', data };
}

export function invalidateCacheKeys(
  kv: KVNamespace | undefined,
  ctx: ExecutionContext | undefined,
  keys: string[]
): void {
  if (!kv || keys.length === 0) return;
  const work = Promise.all(keys.map((key) => kv.delete(key)));
  if (ctx) {
    ctx.waitUntil(work);
  }
}
