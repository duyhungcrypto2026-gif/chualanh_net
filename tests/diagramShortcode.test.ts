import { describe, expect, it } from 'vitest';
import {
  expandDiagramShortcodesToHtml,
  parseDiagramShortcodes,
} from '../src/shared/diagramShortcode';
import { generateEmbedScriptJs } from '../src/modules/seo-geo/domain/generators';
import { createInitialSeedState } from '../src/data/seedData';

describe('Diagram Shortcode Parser & Embed.js Generator', () => {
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

  it('generates self-resizing /embed.js script referencing the origin', () => {
    const js = generateEmbedScriptJs('https://chualanh.net');
    expect(js).toContain('https://chualanh.net');
    expect(js).toContain('chualanh:resize');
    expect(js).toContain('data-chualanh-embed');
  });
});
