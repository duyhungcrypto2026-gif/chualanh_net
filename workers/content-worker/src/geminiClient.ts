import type {
  ContentWorkerEnv,
  GeneratedArticlePayload,
  ImageProvider,
  InternalLinkCandidate,
  QueueItemRow,
  RiskLevel,
  UploadedR2Image,
} from './types';
import { listAllCategories, resolveCategoryMapping } from './schemaMap';

const R2_IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

function extractJsonObject(rawText: string): string {
  const trimmed = (rawText || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Gemini không trả về khối JSON hợp lệ.');
  }
  return candidate.slice(start, end + 1);
}

async function callGeminiGroundedJson<T>(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
  useGoogleSearch: boolean;
}): Promise<T> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent`;

  const body: Record<string, unknown> = {
    system_instruction: {
      parts: [{ text: params.systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: params.userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 16384,
    },
  };

  if (params.useGoogleSearch) {
    body.tools = [{ google_search: {} }];
  } else {
    (body.generationConfig as Record<string, unknown>).responseMimeType = 'application/json';
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey,
      'User-Agent': 'aistudio-build',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API lỗi (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const combinedText = (data.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('\n')
    .trim();

  if (!combinedText) {
    throw new Error('Gemini API trả về nội dung rỗng.');
  }

  const jsonStr = extractJsonObject(combinedText);
  return JSON.parse(jsonStr) as T;
}

export async function generateAutoIdeationTopic(params: {
  env: ContentWorkerEnv;
  existingTitles: string[];
}): Promise<{
  topic_title: string;
  category_slug: string;
  target_keywords: string;
  risk_level: RiskLevel;
}> {
  const apiKey = (params.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) throw new Error('Thiếu secret GEMINI_API_KEY.');
  const model = (params.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const pillars = listAllCategories()
    .map((c) => `- ${c.specSlug}: ${c.label}`)
    .join('\n');

  const systemInstruction = [
    'Bạn là Tổng Biên Tập của Ban Biên Tập chualanh.net (thư viện tri thức lối sống thuận tự nhiên, thực dưỡng hiện đại và an toàn dược thảo chuẩn YMYL).',
    'Tuyệt đối không nhắc tên cá nhân, kênh YouTube hay cửa hàng bên ngoài.',
    'Chỉ trả về DUY NHẤT 1 JSON object hợp lệ với 4 khóa: topic_title, category_slug, target_keywords, risk_level.',
  ].join('\n');

  const userPrompt = [
    'Đề xuất 1 chủ đề bài viết chuyên sâu mới KHÔNG trùng lặp với danh sách đã xuất bản dưới đây.',
    '6 trụ cột hợp lệ (chọn 1 category_slug chính xác):',
    pillars,
    'risk_level thuộc: "low" | "moderate_ymyl" | "high_toxicity_risk".',
    `Danh sách tiêu đề gần đây (${params.existingTitles.length} bài):`,
    params.existingTitles.slice(0, 100).map((t, i) => `${i + 1}. ${t}`).join('\n'),
  ].join('\n\n');

  const parsed = await callGeminiGroundedJson<{
    topic_title: string;
    category_slug: string;
    target_keywords?: string;
    risk_level?: RiskLevel;
  }>({
    apiKey,
    model,
    systemInstruction,
    userPrompt,
    useGoogleSearch: false,
  });

  const mapped = resolveCategoryMapping(parsed.category_slug) || listAllCategories()[1];
  return {
    topic_title: (parsed.topic_title || '').trim() || 'Nguyên tắc cân bằng bữa ăn và nhịp sinh học hằng ngày',
    category_slug: mapped.specSlug,
    target_keywords: (parsed.target_keywords || '').trim(),
    risk_level: parsed.risk_level || 'moderate_ymyl',
  };
}

export async function generateGroundedArticle(params: {
  env: ContentWorkerEnv;
  item: QueueItemRow;
  internalLinks: InternalLinkCandidate[];
}): Promise<GeneratedArticlePayload> {
  const apiKey = (params.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) throw new Error('Thiếu secret GEMINI_API_KEY.');
  const model = (params.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const category = resolveCategoryMapping(params.item.category_slug) || listAllCategories()[1];

  const internalLinkHints = params.internalLinks
    .slice(0, 18)
    .map((l) => `- /bai-viet/${l.slug} : ${l.title}`)
    .join('\n');

  const toxicityRules =
    params.item.risk_level === 'high_toxicity_risk'
      ? [
          'CẢNH BÁO BẮT BUỘC (high_toxicity_risk):',
          '- Bắt buộc có khối <aside class="cl-toxicity-alert" data-cta-locked="true"> cảnh báo độc tính rõ ràng.',
          '- TUYỆT ĐỐI KHÔNG chèn .cl-cta-box hoặc bất kỳ link thương mại /go/ nào.',
        ].join('\n')
      : '- Nếu có hộp chuyển đổi nhẹ cuối bài, chỉ dùng giọng điệu giáo dục tham khảo; tuyệt đối không cam kết chữa khỏi bệnh.';

  const systemInstruction = [
    'Bạn là Ban Biên Tập chualanh.net — viết bài tri thức sức khỏe & lối sống thuận tự nhiên chuẩn YMYL 10 khối tiếng Việt.',
    'Nguyên tắc bất biến:',
    '1. Thương hiệu độc lập duy nhất: Ban Biên Tập chualanh.net. Không nhắc tên cá nhân, kênh YouTube, phòng khám hay cửa hàng ngoài.',
    '2. Tuyệt đối KHÔNG hứa chữa khỏi 100%, không khuyên bỏ thuốc tây, không gọi bất kỳ thực phẩm/thảo mộc nào là thần dược.',
    '3. Sử dụng Google Search Grounding để trích dẫn ít nhất 2 nguồn y khoa uy tín có URL thật (WHO, NIH, PubMed, Mayo Clinic, Cleveland Clinic, TGA, Bộ Y tế).',
    '4. Bài viết phải đạt TỐI THIỂU 1.750 từ tiếng Việt giàu giá trị thực hành.',
    '5. Chèn 2–3 liên kết nội bộ tự nhiên bằng thẻ <a href="/bai-viet/..."> lấy đúng từ danh sách bài hiện có.',
    '6. Chỉ xuất DUY NHẤT 1 JSON object hợp lệ (không bọc lời giải thích ngoài JSON).',
  ].join('\n');

  const userPrompt = [
    `Chủ đề: ${params.item.topic_title}`,
    `Trụ cột: ${category.label} (${category.specSlug})`,
    `Từ khóa mục tiêu: ${params.item.target_keywords || params.item.topic_title}`,
    `Mức rủi ro YMYL: ${params.item.risk_level}`,
    toxicityRules,
    '',
    'Danh sách bài viết nội bộ sẵn có để chèn 2–3 internal links:',
    internalLinkHints || '(chưa có bài nội bộ)',
    '',
    'Cấu trúc HTML bắt buộc trong `body_html` phải chứa ĐỦ 10 class sau:',
    '1. <aside class="cl-story"> (câu chuyện/tình huống đời thường mở bài)',
    '2. <section class="cl-geo-answer"> (tóm tắt Answer-First 45–65 từ)',
    '3. <aside class="cl-red-flags"> (dấu hiệu cờ đỏ cần đi khám/cấp cứu ngay)',
    '4. <section class="cl-counterpoint"> (góc nhìn phản biện & ranh giới khoa học)',
    '5. <figure class="cl-inline-figure"><img src="{{INLINE_IMAGE_URL}}" alt="..." /><figcaption>...</figcaption></figure>',
    '6. <div class="cl-table-wrap"><table class="cl-table">...</table></div> (bảng đối chiếu cụ thể)',
    '7. <section class="cl-three-pillars"> với <div class="cl-pillars-grid"> và 3 <div class="cl-pillar-card">',
    '8. <section class="cl-experiment"> (thử nghiệm thói quen 7 ngày thực tế)',
    '9. <section class="cl-faq"> gồm đúng 5 <details class="cl-faq-item"><summary>...</summary><p>...</p></details>',
    '10. <aside class="cl-ymyl-banner"> (tuyên bố minh bạch giáo dục lối sống YMYL)',
    '',
    'Trường `svg_diagram` phải là 1 thẻ <svg viewBox="0 0 840 400" xmlns="http://www.w3.org/2000/svg"> có <style> hỗ trợ cả sáng và [data-theme="night"] .bg { fill: #1b1815; }.',
    '',
    'Schema JSON trả về (bắt buộc đủ các trường):',
    '{',
    '  "slug": "duong-dan-khong-dau",',
    '  "title": "Tiêu đề chuẩn SEO tiếng Việt",',
    '  "meta_title": "Meta title <= 65 ký tự",',
    '  "meta_description": "Meta description <= 155 ký tự",',
    '  "excerpt": "Tóm tắt 2 câu",',
    '  "geo_direct_answer": "Đoạn trả lời trực tiếp 45-65 từ",',
    '  "reading_time_min": 10,',
    '  "cover_image_prompt": "English editorial botanical photography prompt, Morning Dew light, natural ceramic & herbs, no text",',
    '  "cover_image_alt": "Mô tả ảnh bìa tiếng Việt",',
    '  "cover_image_caption": "Chú thích ảnh bìa tiếng Việt",',
    '  "inline_image_prompt": "English calm editorial photograph for inline section, natural daylight, no text",',
    '  "inline_image_alt": "Mô tả ảnh minh họa tiếng Việt",',
    '  "inline_image_caption": "Chú thích ảnh minh họa tiếng Việt",',
    '  "svg_diagram": "<svg ...>...</svg>",',
    '  "svg_caption": "Chú thích biểu đồ tiếng Việt",',
    '  "body_html": "HTML 10 khối hoàn chỉnh >= 1.750 từ",',
    '  "micro_habit_swap": { "before": "...", "after": "...", "impact": "...", "timeNeeded": "7 ngày" },',
    '  "outline_sections": ["Mục 1", "Mục 2", "Mục 3"],',
    '  "faq": [{ "q": "...", "a": "..." }],',
    '  "references": [{ "title": "...", "source": "WHO / NIH / ...", "url": "https://..." }]',
    '}',
  ].join('\n');

  return callGeminiGroundedJson<GeneratedArticlePayload>({
    apiKey,
    model,
    systemInstruction,
    userPrompt,
    useGoogleSearch: true,
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/^data:image\/[a-z+]+;base64,/i, '').trim();
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as unknown as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function generateImageBytes(
  env: ContentWorkerEnv,
  prompt: string,
  provider: ImageProvider
): Promise<{ bytes: Uint8Array; mimeType: string; ext: string }> {
  const safePrompt = `${prompt}. Editorial natural daylight photography, Morning Dew botanical sanctuary aesthetic, warm linen and ceramic textures, soft organic depth of field, strictly no text, no watermarks, no logos.`;

  if (provider === 'gemini_imagen') {
    const apiKey = (env.GEMINI_API_KEY || '').trim();
    if (!apiKey) throw new Error('Thiếu GEMINI_API_KEY cho gemini_imagen.');
    const endpoint =
      'https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify({
        instances: [{ prompt: safePrompt }],
        parameters: { sampleCount: 1, aspectRatio: '16:9', outputMimeType: 'image/jpeg' },
      }),
    });
    if (!res.ok) {
      throw new Error(`Imagen 3 lỗi (${res.status}): ${(await res.text()).slice(0, 220)}`);
    }
    const json = (await res.json()) as {
      predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
    };
    const b64 = json.predictions?.[0]?.bytesBase64Encoded;
    if (!b64) throw new Error('Imagen 3 không trả về dữ liệu ảnh.');
    return {
      bytes: base64ToUint8Array(b64),
      mimeType: json.predictions?.[0]?.mimeType || 'image/jpeg',
      ext: 'jpg',
    };
  }

  // Default: Cloudflare Workers AI Flux Schnell ($0 Free tier, internal network)
  if (!env.AI) {
    throw new Error('Binding Workers AI (env.AI) chưa được khai báo trong wrangler.toml.');
  }
  const result = (await env.AI.run('@cf/black-forest-labs/flux-1-schnell', {
    prompt: safePrompt,
    steps: 4,
  })) as { image?: string } | Uint8Array | ArrayBuffer;

  if (result instanceof Uint8Array) {
    return { bytes: result, mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (result instanceof ArrayBuffer) {
    return { bytes: new Uint8Array(result), mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (result && typeof result === 'object' && typeof result.image === 'string') {
    return { bytes: base64ToUint8Array(result.image), mimeType: 'image/jpeg', ext: 'jpg' };
  }
  throw new Error('Workers AI flux-1-schnell trả về định dạng ảnh không hỗ trợ.');
}

export async function generateAndUploadArticleImages(params: {
  env: ContentWorkerEnv;
  articleSlug: string;
  coverPrompt: string;
  coverAlt: string;
  inlinePrompt: string;
  inlineAlt: string;
}): Promise<{ cover: UploadedR2Image; inline: UploadedR2Image; provider: ImageProvider }> {
  const provider: ImageProvider =
    params.env.IMAGE_PROVIDER === 'gemini_imagen' ? 'gemini_imagen' : 'workers_ai';
  const r2PublicBase = (params.env.R2_PUBLIC_URL || 'https://media.chualanh.net').replace(/\/+$/, '');

  const uploadOne = async (
    role: 'cover' | 'inline',
    prompt: string,
    altText: string
  ): Promise<UploadedR2Image> => {
    const { bytes, mimeType, ext } = await generateImageBytes(params.env, prompt, provider);
    const sha256 = await computeSha256Hex(bytes);
    const objectKey = `articles/auto-${params.articleSlug}/${role}.${ext}`;
    const publicUrl = `${r2PublicBase}/${objectKey}`;

    await params.env.MEDIA_BUCKET.put(objectKey, bytes, {
      httpMetadata: {
        contentType: mimeType,
        cacheControl: R2_IMMUTABLE_CACHE,
      },
      customMetadata: {
        sha256,
        articleSlug: params.articleSlug,
        role,
        provider,
      },
    });

    return {
      role,
      assetId: `r2-auto-${params.articleSlug}-${role}-${sha256.slice(0, 8)}`,
      objectKey,
      publicUrl,
      mimeType,
      sizeBytes: bytes.byteLength,
      sha256,
      altText,
      width: 1200,
      height: 675,
    };
  };

  const [cover, inline] = await Promise.all([
    uploadOne('cover', params.coverPrompt, params.coverAlt),
    uploadOne('inline', params.inlinePrompt, params.inlineAlt),
  ]);

  return { cover, inline, provider };
}
