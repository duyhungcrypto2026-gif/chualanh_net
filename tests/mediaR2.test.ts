import { describe, expect, it } from 'vitest';
import {
  buildR2ObjectKey,
  buildR2PublicUrl,
  isValidR2ObjectKey,
  MAX_R2_UPLOAD_BYTES,
  validateR2Upload,
} from '../src/modules/media-r2/domain/mediaRules';

describe('Cloudflare R2 Media Validation & Key Builder', () => {
  it('validates allowed image MIME types and 5MB size limit', () => {
    expect(validateR2Upload('image/webp', 120_000)).toEqual({
      ok: true,
      extension: 'webp',
      detectedMime: 'image/webp',
    });
    expect(validateR2Upload('image/jpeg', 500_000)).toEqual({
      ok: true,
      extension: 'jpg',
      detectedMime: 'image/jpeg',
    });
    expect(validateR2Upload('image/png', 1024)).toEqual({
      ok: true,
      extension: 'png',
      detectedMime: 'image/png',
    });
    expect(validateR2Upload('image/avif', 2048)).toEqual({
      ok: true,
      extension: 'avif',
      detectedMime: 'image/avif',
    });

    expect(validateR2Upload('image/svg+xml', 1024).ok).toBe(false);
    expect(validateR2Upload('application/pdf', 1024).ok).toBe(false);
    expect(validateR2Upload('image/png', 0).ok).toBe(false);
    expect(validateR2Upload('image/png', MAX_R2_UPLOAD_BYTES + 1).ok).toBe(false);
  });

  it('builds safe R2 object keys and blocks path traversal', () => {
    const key = buildR2ObjectKey('article', 'webp', '123e4567-e89b-12d3-a456-426614174000', 1760000000000);
    expect(key).toBe('uploads/article/1760000000000-123e4567-e89b-12d3-a456-426614174000.webp');
    expect(buildR2PublicUrl(key)).toBe(`/api/files/${key}`);

    expect(isValidR2ObjectKey(key)).toBe(true);
    expect(isValidR2ObjectKey('../secret.txt')).toBe(false);
    expect(isValidR2ObjectKey('/etc/passwd')).toBe(false);
    expect(isValidR2ObjectKey('uploads/article/../../x.png')).toBe(false);
    expect(isValidR2ObjectKey('')).toBe(false);
  });
});
