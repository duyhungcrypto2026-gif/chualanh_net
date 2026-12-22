import { describe, expect, it } from 'vitest';
import { constantTimeEqual, extractBearerToken, verifyAdminToken } from '../src/shared/auth';

describe('Admin Bearer Token Authentication (verifyAdminToken)', () => {
  it('accepts exact Bearer token using constant-time comparison', () => {
    expect(constantTimeEqual('chualanh-secret-2026', 'chualanh-secret-2026')).toBe(true);

    const req = new Request('https://chualanh.net/api/admin/articles', {
      method: 'POST',
      headers: { Authorization: 'Bearer chualanh-secret-2026' },
    });

    expect(extractBearerToken(req.headers.get('Authorization'))).toBe('chualanh-secret-2026');
    expect(verifyAdminToken(req, 'chualanh-secret-2026')).toBe(true);
  });

  it('rejects missing header, wrong token, different length, or unset server token', () => {
    expect(constantTimeEqual('short', 'short-longer')).toBe(false);
    expect(constantTimeEqual('chualanh-secret-2026', 'chualanh-secret-2027')).toBe(false);
    expect(constantTimeEqual('', '')).toBe(false);

    const missingHeader = new Request('https://chualanh.net/api/admin/articles', {
      method: 'POST',
    });
    const wrongScheme = new Request('https://chualanh.net/api/admin/articles', {
      method: 'POST',
      headers: { Authorization: 'Basic YWRtaW46cGFzcw==' },
    });
    const wrongToken = new Request('https://chualanh.net/api/admin/articles', {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong-token-value' },
    });
    const mismatchedLength = new Request('https://chualanh.net/api/admin/articles', {
      method: 'POST',
      headers: { Authorization: 'Bearer chualanh' },
    });

    expect(verifyAdminToken(missingHeader, 'chualanh-secret-2026')).toBe(false);
    expect(verifyAdminToken(wrongScheme, 'chualanh-secret-2026')).toBe(false);
    expect(verifyAdminToken(wrongToken, 'chualanh-secret-2026')).toBe(false);
    expect(verifyAdminToken(mismatchedLength, 'chualanh-secret-2026')).toBe(false);
    expect(verifyAdminToken(wrongToken, '')).toBe(false);
    expect(verifyAdminToken(wrongToken, undefined)).toBe(false);
  });
});
