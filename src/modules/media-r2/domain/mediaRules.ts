export const ALLOWED_R2_IMAGE_MIMES = new Set([
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/avif',
]);

export const MAX_R2_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export const R2_IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export interface MediaValidationResult {
  ok: boolean;
  error?: string;
  extension?: string;
  detectedMime?: string;
}

/**
 * Inspects the first 12 bytes (magic signature) of uploaded binary data
 * to verify genuine JPEG, PNG, WEBP, or AVIF content (blocks spoofed extensions/MIME).
 */
export function detectImageMagicBytes(
  bytes: Uint8Array
): 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif' | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WEBP: "RIFF" .... "WEBP"
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'image/webp';
  }

  // AVIF / ISO BMFF: .... "ftyp" ("avif" | "avis" | "mif1")
  const ftyp = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
  const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (ftyp === 'ftyp' && (brand === 'avif' || brand === 'avis' || brand === 'mif1')) {
    return 'image/avif';
  }

  return null;
}

export function validateR2Upload(
  mimeType: string,
  sizeBytes: number,
  bytes?: Uint8Array
): MediaValidationResult {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_R2_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'Dung lượng ảnh phải từ 1 byte đến tối đa 5MB.',
    };
  }

  const declaredMime = mimeType.trim().toLowerCase();
  let effectiveMime = declaredMime;

  if (bytes) {
    const detected = detectImageMagicBytes(bytes);
    if (!detected) {
      return {
        ok: false,
        error: 'Chữ ký nhị phân tệp không phải ảnh JPEG, PNG, WEBP hoặc AVIF hợp lệ.',
      };
    }
    if (declaredMime && declaredMime !== 'application/octet-stream' && declaredMime !== detected) {
      return {
        ok: false,
        error: `Định dạng khai báo (${declaredMime}) không khớp với dữ liệu ảnh thực tế (${detected}).`,
      };
    }
    effectiveMime = detected;
  }

  if (!ALLOWED_R2_IMAGE_MIMES.has(effectiveMime)) {
    return {
      ok: false,
      error: 'Chỉ hỗ trợ định dạng ảnh hợp lệ: WEBP, JPEG, PNG hoặc AVIF.',
    };
  }

  const rawExt = effectiveMime.split('/')[1] || 'webp';
  const extension = rawExt === 'jpeg' ? 'jpg' : rawExt;
  return { ok: true, extension, detectedMime: effectiveMime };
}

export function sanitizeEntityType(entityType?: string): string {
  const cleaned = (entityType || 'article')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return cleaned || 'article';
}

export function buildR2ObjectKey(
  entityType: string,
  extension: string,
  uuid: string = crypto.randomUUID(),
  timestamp: number = Date.now()
): string {
  const safeEntity = sanitizeEntityType(entityType);
  const safeExt = extension.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'webp';
  const safeUuid = uuid.replace(/[^a-z0-9-]/gi, '') || 'asset';
  return `uploads/${safeEntity}/${timestamp}-${safeUuid}.${safeExt}`;
}

/**
 * Strictly allows serving only keys under `uploads/` prefix (blocks private `backups/` and traversal).
 */
export function isValidR2ObjectKey(objectKey: string): boolean {
  if (!objectKey || objectKey.length > 512) return false;
  if (!objectKey.startsWith('uploads/')) return false;
  if (objectKey.includes('..') || objectKey.includes('\\')) return false;
  if (/[\0\r\n]/.test(objectKey)) return false;
  return true;
}

export function buildR2PublicUrl(objectKey: string): string {
  return `/api/files/${objectKey}`;
}

/**
 * Computes lowercase SHA-256 hex digest using standard Web Crypto API
 * (works identically in Cloudflare Workers and Node.js 20+).
 */
export async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

