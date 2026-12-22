/**
 * Constant-time string comparison using Web Standards TextEncoder.
 * Prevents timing side-channel leaks when verifying ADMIN_TOKEN.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);

  const maxLen = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;

  for (let i = 0; i < maxLen; i++) {
    const byteA = i < bufA.length ? bufA[i] : 0;
    const byteB = i < bufB.length ? bufB[i] : 0;
    diff |= byteA ^ byteB;
  }

  return diff === 0 && bufA.length > 0;
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export function verifyAdminToken(request: Request, expectedToken: string | undefined): boolean {
  if (!expectedToken || expectedToken.trim().length === 0) {
    return false;
  }
  const provided = extractBearerToken(request.headers.get('Authorization'));
  if (!provided) {
    return false;
  }
  return constantTimeEqual(provided, expectedToken.trim());
}
