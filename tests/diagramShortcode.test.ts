import { describe, expect, it } from 'vitest';
import {
  expandDiagramShortcodesToHtml,
  isSafeSvgMarkup,
  parseDiagramShortcodes,
  sanitizeSvgMarkup,
} from '../src/shared/diagramShortcode';
import { generateEmbedScriptJs } from '../src/modules/seo-geo/domain/generators';
import { createInitialSeedState } from '../src/data/seedData';

describe('Diagram Shortcode Parser, SVG Sanitizer & Embed.js Generator', () => {
  it('parses [diagram slug="..." caption="..."] shortcodes and expands them with XSS-safe escaping', () => {
    const seed = createInitialSeedState();
    const md =
      'Đoạn mở đầu.\n\n[diagram slug="thap-thuc-pham-cau-5" caption="Chú thích <script>alert(1)</script> an toàn"]\n\nĐoạn kết.';

    const parsed = parseDiagramShortcodes(md);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].slug).toBe('thap-thuc-pham-cau-5');
    expect(parsed[0].caption).toContain('Chú thích');

    const html = expandDiagramShortcodesToHtml(md, seed.diagrams);
    expect(html).toContain('<figure class="chualanh-diagram" data-diagram-slug="thap-thuc-pham-cau-5"');
    expect(html).toContain('<svg');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('rejects and sanitizes unsafe SVG payloads (script, foreignObject, inline handlers, javascript href)', () => {
    const validSvg =
      '<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="100" fill="#F8F6F1"/><text x="100" y="55">An toàn</text></svg>';
    expect(isSafeSvgMarkup(validSvg)).toBe(true);

    const maliciousForeignObj =
      '<svg viewBox="0 0 100 100"><foreignObject><body onload="alert(1)"><script>alert(2)</script></body></foreignObject><a xlink:href="javascript:alert(3)"><rect width="10" height="10"/></a></svg>';
    expect(isSafeSvgMarkup(maliciousForeignObj)).toBe(false);

    const sanitized = sanitizeSvgMarkup(maliciousForeignObj);
    expect(sanitized).not.toContain('foreignObject');
    expect(sanitized).not.toContain('<script');
    expect(sanitized).not.toContain('onload=');
    expect(sanitized).not.toContain('javascript:');
  });

  it('generates self-resizing /embed.js script referencing the origin', () => {
    const js = generateEmbedScriptJs('https://chualanh.net');
    expect(js).toContain('https://chualanh.net');
    expect(js).toContain('chualanh:resize');
    expect(js).toContain('data-chualanh-embed');
  });
});
